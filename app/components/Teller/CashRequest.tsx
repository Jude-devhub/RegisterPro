'use client';

import { useState } from 'react';
import { FaMoneyBillWave, FaArrowUp, FaArrowDown } from 'react-icons/fa';

interface CashRequestProps {
  onSubmit: (type: string, amount: number, reason: string) => Promise<void>;
}

export default function CashRequest({ onSubmit }: CashRequestProps) {
  const [type, setType] = useState<'CASH_IN' | 'CASH_OUT'>('CASH_OUT');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }
    
    if (!reason.trim()) {
      toast.error('Please provide a reason');
      return;
    }
    
    setLoading(true);
    try {
      await onSubmit(type, parseFloat(amount), reason);
      setAmount('');
      setReason('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
      <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
        <FaMoneyBillWave className="text-primary" />
        Request Cash
      </h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block mb-2 font-semibold">Transaction Type</label>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setType('CASH_OUT')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                type === 'CASH_OUT'
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 hover:bg-green-400'
              }`}
            >
              <FaArrowDown /> Withdraw
            </button>
            <button
              type="button"
              onClick={() => setType('CASH_IN')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-colors ${
                type === 'CASH_IN'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 hover:bg-blue-400'
              }`}
            >
              <FaArrowUp /> Deposit
            </button>
          </div>
        </div>
        
        <div>
          <label className="block mb-2 font-semibold">Amount ($)</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700"
            placeholder="Enter amount"
            required
          />
        </div>
        
        <div>
          <label className="block mb-2 font-semibold">Reason</label>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700"
            placeholder="e.g., Customer withdrawal, Cash deposit"
            required
          />
        </div>
        
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-gradient-to-r from-primary to-secondary text-white rounded-lg hover:shadow-lg transition-all disabled:opacity-50"
        >
          {loading ? 'Submitting...' : 'Submit Request'}
        </button>
      </form>
    </div>
  );
}