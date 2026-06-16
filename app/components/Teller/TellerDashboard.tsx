'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/app/contexts/AuthContext';
import TellerBalance from './TellerBalance';
import CashRequest from './CashRequest';
import TransactionHistory from '../Common/TransactionHistory';
import { Transaction } from '@/app/types';
import toast from 'react-hot-toast';

export default function TellerDashboard() {
  const { user } = useAuth();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchTransactions();
    }
  }, [user]);

  const fetchTransactions = async () => {
    try {
      const response = await fetch(
        `/api/transactions?sender_id=${user?.id}`
      );

      if (!response.ok) {
        throw new Error('Failed to load transactions');
      }

      const data = await response.json();
      setTransactions(data.transactions || []);
    } catch (error) {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const handleRequest = async (
    type: 'CASH_IN' | 'CASH_OUT',
    amount: number,
    reason: string
  ) => {
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transaction_type: type,
          amount,
          reason,
          sender_id: user?.id,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Request failed');
      }

      toast.success('Request submitted successfully!');

      await fetchTransactions();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-10">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* TOP GRID */}
      <div className="grid md:grid-cols-2 gap-6">

        {/* FIXED: TellerBalance should NOT receive balance prop */}
        <TellerBalance />

        <CashRequest onSubmit={handleRequest} />

      </div>

      {/* TRANSACTIONS */}
      <TransactionHistory
        transactions={transactions}
      />

    </div>
  );
}