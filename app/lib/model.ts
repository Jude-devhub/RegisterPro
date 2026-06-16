import { query, transaction } from './db';
import bcrypt from 'bcryptjs';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'TELLER' | 'HEAD_CASHIER' | 'ADMIN';
  teller_id?: string;
  cash_balance: number;
  created_at: Date;
  is_active: boolean;
}

export interface Transaction {
  id: string;
  transaction_type: 'CASH_IN' | 'CASH_OUT' | 'TRANSFER' | 'ADJUSTMENT';
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED';
  reason?: string;
  sender_id: string;
  receiver_id?: string;
  approved_by_id?: string;
  created_at: Date;
  processed_at?: Date;
  reference_number: string;
}

export const UserModel = {
  async findByEmail(email: string): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE email = $1 AND is_active = true',
      [email]
    );
    return result.rows[0] || null;
  },

  async findById(id: string): Promise<User | null> {
    const result = await query(
      'SELECT * FROM users WHERE id = $1 AND is_active = true',
      [id]
    );
    return result.rows[0] || null;
  },

  async create(user: {
    email: string;
    name: string;
    password: string;
    role?: string;
    teller_id?: string;
  }): Promise<User> {
    const hashedPassword = await bcrypt.hash(user.password, 10);
    const result = await query(
      `INSERT INTO users (email, name, password_hash, role, teller_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [user.email, user.name, hashedPassword, user.role || 'TELLER', user.teller_id]
    );
    return result.rows[0];
  },

  async updateBalance(userId: string, amount: number): Promise<void> {
    await query(
      'UPDATE users SET cash_balance = cash_balance + $1 WHERE id = $2',
      [amount, userId]
    );
  },

  async getTellerBalances(): Promise<any[]> {
    const result = await query('SELECT * FROM teller_balances');
    return result.rows;
  },
};

export const VaultModel = {
  async getBalance(): Promise<number> {
    const result = await query(
      'SELECT total_balance FROM vault WHERE id = $1',
      ['vault_main']
    );
    return result.rows[0]?.total_balance || 0;
  },

  async updateBalance(amount: number, userId: string): Promise<void> {
    await query(
      `UPDATE vault 
       SET total_balance = total_balance + $1,
           last_updated = CURRENT_TIMESTAMP,
           last_updated_by = $2
       WHERE id = 'vault_main'`,
      [amount, userId]
    );
  },
};

export const TransactionModel = {
  async create(transaction: {
    type: string;
    amount: number;
    reason?: string;
    senderId: string;
    receiverId?: string;
  }): Promise<Transaction> {
    const result = await query(
      `INSERT INTO transactions (transaction_type, amount, reason, sender_id, receiver_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [transaction.type, transaction.amount, transaction.reason, transaction.senderId, transaction.receiverId]
    );
    return result.rows[0];
  },

  async findPending(): Promise<any[]> {
    const result = await query(
      `SELECT t.*, 
              u.name as sender_name, u.teller_id as sender_teller_id,
              u2.name as receiver_name
       FROM transactions t
       LEFT JOIN users u ON t.sender_id = u.id
       LEFT JOIN users u2 ON t.receiver_id = u2.id
       WHERE t.status = 'PENDING'
       ORDER BY t.created_at ASC`
    );
    return result.rows;
  },

  async findByUser(userId: string, limit: number = 50): Promise<any[]> {
    const result = await query(
      `SELECT t.*, 
              u.name as approved_by_name
       FROM transactions t
       LEFT JOIN users u ON t.approved_by_id = u.id
       WHERE t.sender_id = $1 OR t.receiver_id = $1
       ORDER BY t.created_at DESC
       LIMIT $2`,
      [userId, limit]
    );
    return result.rows;
  },

  async approveWithProcedure(transactionId: string, approvedById: string, notes?: string): Promise<any> {
    const result = await query(
      'SELECT * FROM approve_cash_movement($1, $2, $3)',
      [transactionId, approvedById, notes || null]
    );
    return result.rows[0];
  },

  async getSummary(startDate?: Date, endDate?: Date): Promise<any> {
    let queryText = `
      SELECT 
        COUNT(*) as total_transactions,
        SUM(CASE WHEN transaction_type = 'CASH_IN' THEN amount ELSE 0 END) as total_cash_in,
        SUM(CASE WHEN transaction_type = 'CASH_OUT' THEN amount ELSE 0 END) as total_cash_out,
        COUNT(CASE WHEN status = 'PENDING' THEN 1 END) as pending_count,
        COUNT(CASE WHEN status = 'APPROVED' THEN 1 END) as approved_count,
        COUNT(CASE WHEN status = 'REJECTED' THEN 1 END) as rejected_count
      FROM transactions
      WHERE 1=1
    `;
    
    const params: any[] = [];
    if (startDate) {
      params.push(startDate);
      queryText += ` AND created_at >= $${params.length}`;
    }
    if (endDate) {
      params.push(endDate);
      queryText += ` AND created_at <= $${params.length}`;
    }
    
    const result = await query(queryText, params);
    return result.rows[0];
  },
};