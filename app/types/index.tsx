export type UserRole = 'TELLER' | 'HEAD_CASHIER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: UserRole;
  tellerId?: string;
  cashBalance: number;
  createdAt: Date;
}

export interface Transaction {
  id: string;
  type: 'CASH_IN' | 'CASH_OUT' | 'TRANSFER' | 'ADJUSTMENT';
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED';
  reason?: string;
  senderId: string;
  receiverId?: string;
  approvedById?: string;
  createdAt: Date;
  processedAt?: Date;
  notes?: string;
  sender?: User;
  receiver?: User;
  approvedBy?: User;
}

export interface Vault {
  id: string;
  totalBalance: number;
  lastUpdated: Date;
}

export interface CashRequest {
  type: 'CASH_IN' | 'CASH_OUT';
  amount: number;
  reason: string;
}