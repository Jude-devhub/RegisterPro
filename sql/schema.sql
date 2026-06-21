-- Create database
CREATE DATABASE IF NOT EXISTS registerpro;
\c registerpro;

-- Create ENUM types
CREATE TYPE user_role AS ENUM ('TELLER', 'HEAD_CASHIER', 'ADMIN');
CREATE TYPE transaction_type AS ENUM ('CASH_IN', 'CASH_OUT', 'TRANSFER', 'ADJUSTMENT');
CREATE TYPE transaction_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'COMPLETED', 'CANCELLED');

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'TELLER',
    teller_id VARCHAR(50) UNIQUE,
    cash_balance DECIMAL(15,2) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT true,
    CONSTRAINT valid_balance CHECK (cash_balance >= 0)
);

-- Vault table
CREATE TABLE IF NOT EXISTS vault (
    id VARCHAR(50) PRIMARY KEY DEFAULT 'vault_main',
    total_balance DECIMAL(15,2) DEFAULT 0,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_updated_by UUID REFERENCES users(id),
    CONSTRAINT valid_vault_balance CHECK (total_balance >= 0)
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    transaction_type transaction_type NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    status transaction_status DEFAULT 'PENDING',
    reason TEXT,
    sender_id UUID NOT NULL REFERENCES users(id),
    receiver_id UUID REFERENCES users(id),
    approved_by_id UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP,
    notes TEXT,
    reference_number VARCHAR(100) UNIQUE,
    CONSTRAINT valid_amount CHECK (amount > 0)
);

-- Create indexes for better performance
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_teller_id ON users(teller_id);
CREATE INDEX idx_transactions_sender ON transactions(sender_id);
CREATE INDEX idx_transactions_receiver ON transactions(receiver_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_created ON transactions(created_at DESC);
CREATE INDEX idx_transactions_reference ON transactions(reference_number);

-- Create view for transaction summary
CREATE VIEW transaction_summary AS
SELECT 
    DATE(created_at) as date,
    transaction_type,
    COUNT(*) as transaction_count,
    SUM(amount) as total_amount,
    SUM(CASE WHEN status = 'APPROVED' THEN amount ELSE 0 END) as approved_amount
FROM transactions
GROUP BY DATE(created_at), transaction_type;

-- Create view for teller balances
CREATE VIEW teller_balances AS
SELECT 
    u.id,
    u.name,
    u.teller_id,
    u.cash_balance,
    COUNT(t.id) as pending_requests,
    SUM(CASE WHEN t.status = 'PENDING' AND t.transaction_type = 'CASH_OUT' THEN t.amount ELSE 0 END) as pending_withdrawals
FROM users u
LEFT JOIN transactions t ON u.id = t.sender_id AND t.status = 'PENDING'
WHERE u.role = 'TELLER'
GROUP BY u.id, u.name, u.teller_id, u.cash_balance;

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for users table
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Function to generate reference number
CREATE OR REPLACE FUNCTION generate_reference_number()
RETURNS TRIGGER AS $$
BEGIN
    NEW.reference_number = 'TXN-' || TO_CHAR(NEW.created_at, 'YYYYMMDD') || '-' || 
                          LPAD(CAST(NEXTVAL('ref_number_seq') AS TEXT), 6, '0');
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create sequence for reference numbers
CREATE SEQUENCE IF NOT EXISTS ref_number_seq START 1;

-- Trigger to auto-generate reference number
CREATE TRIGGER generate_transaction_reference
    BEFORE INSERT ON transactions
    FOR EACH ROW
    EXECUTE FUNCTION generate_reference_number();

-- Stored procedure for cash movement approval
CREATE OR REPLACE FUNCTION approve_cash_movement(
    p_transaction_id UUID,
    p_approved_by UUID,
    p_notes TEXT DEFAULT NULL
)
RETURNS TABLE(
    success BOOLEAN,
    message TEXT,
    new_sender_balance DECIMAL,
    new_vault_balance DECIMAL
) AS $$
DECLARE
    v_transaction RECORD;
    v_sender_balance DECIMAL;
    v_vault_balance DECIMAL;
BEGIN
    -- Get transaction details with lock
    SELECT * INTO v_transaction
    FROM transactions
    WHERE id = p_transaction_id
    FOR UPDATE;
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT FALSE, 'Transaction not found', NULL::DECIMAL, NULL::DECIMAL;
        RETURN;
    END IF;
    
    IF v_transaction.status != 'PENDING' THEN
        RETURN QUERY SELECT FALSE, 'Transaction already processed', NULL::DECIMAL, NULL::DECIMAL;
        RETURN;
    END IF;
    
    -- Process based on transaction type
    IF v_transaction.transaction_type = 'CASH_OUT' THEN
        -- Check vault balance
        SELECT total_balance INTO v_vault_balance FROM vault FOR UPDATE;
        
        IF v_vault_balance < v_transaction.amount THEN
            RETURN QUERY SELECT FALSE, 'Insufficient vault balance', NULL::DECIMAL, NULL::DECIMAL;
            RETURN;
        END IF;
        
        -- Update vault balance
        UPDATE vault 
        SET total_balance = total_balance - v_transaction.amount,
            last_updated = CURRENT_TIMESTAMP,
            last_updated_by = p_approved_by
        WHERE id = 'vault_main';
        
        -- Update teller balance
        UPDATE users 
        SET cash_balance = cash_balance + v_transaction.amount
        WHERE id = v_transaction.sender_id
        RETURNING cash_balance INTO v_sender_balance;
        
    ELSIF v_transaction.transaction_type = 'CASH_IN' THEN
        -- Check teller balance
        SELECT cash_balance INTO v_sender_balance 
        FROM users 
        WHERE id = v_transaction.sender_id 
        FOR UPDATE;
        
        IF v_sender_balance < v_transaction.amount THEN
            RETURN QUERY SELECT FALSE, 'Insufficient teller balance', NULL::DECIMAL, NULL::DECIMAL;
            RETURN;
        END IF;
        
        -- Update vault balance
        UPDATE vault 
        SET total_balance = total_balance + v_transaction.amount,
            last_updated = CURRENT_TIMESTAMP,
            last_updated_by = p_approved_by
        WHERE id = 'vault_main'
        RETURNING total_balance INTO v_vault_balance;
        
        -- Update teller balance
        UPDATE users 
        SET cash_balance = cash_balance - v_transaction.amount
        WHERE id = v_transaction.sender_id
        RETURNING cash_balance INTO v_sender_balance;
    END IF;
    
    -- Update transaction status
    UPDATE transactions
    SET status = 'APPROVED',
        approved_by_id = p_approved_by,
        processed_at = CURRENT_TIMESTAMP,
        notes = COALESCE(p_notes, notes)
    WHERE id = p_transaction_id;
    
    RETURN QUERY SELECT 
        TRUE, 
        'Transaction approved successfully', 
        v_sender_balance,
        v_vault_balance;
END;
$$ LANGUAGE plpgsql;