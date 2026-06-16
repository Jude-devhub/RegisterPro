'use client';

import { useEffect, useState } from 'react';

interface Transaction {
  id: string;
  transaction_type: string;
  amount: number;
  account_number: string;
  account_name: string;
  narration: string;
  status: string;
  teller_name: string;
  created_at: string;
}

export default function TransactionHistory() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const response = await fetch('/api/transactions');

      if (!response.ok) {
        throw new Error('Failed to fetch transactions');
      }

      const data = await response.json();
      setTransactions(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-green-100 text-green-700';

      case 'PENDING':
        return 'bg-yellow-100 text-yellow-700';

      case 'REJECTED':
        return 'bg-red-100 text-red-700';

      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'CASH_IN':
        return 'text-green-600';

      case 'CASH_OUT':
        return 'text-red-600';

      default:
        return 'text-gray-700';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-center text-gray-500">Loading transactions...</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-5 border-b">
        <h2 className="text-xl font-semibold">Transaction History</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-4 py-3 text-left">Date</th>
              <th className="px-4 py-3 text-left">Type</th>
              <th className="px-4 py-3 text-left">Account</th>
              <th className="px-4 py-3 text-left">Amount</th>
              <th className="px-4 py-3 text-left">Narration</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-left">Teller</th>
            </tr>
          </thead>

          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="text-center py-8 text-gray-500"
                >
                  No transactions found.
                </td>
              </tr>
            ) : (
              transactions.map((transaction) => (
                <tr
                  key={transaction.id}
                  className="border-b hover:bg-gray-50"
                >
                  <td className="px-4 py-3">
                    {new Date(transaction.created_at).toLocaleString()}
                  </td>

                  <td
                    className={`px-4 py-3 font-semibold ${getTypeColor(
                      transaction.transaction_type
                    )}`}
                  >
                    {transaction.transaction_type.replace('_', ' ')}
                  </td>

                  <td className="px-4 py-3">
                    <div className="font-medium">
                      {transaction.account_name}
                    </div>
                    <div className="text-sm text-gray-500">
                      {transaction.account_number}
                    </div>
                  </td>

                  <td className="px-4 py-3 font-semibold">
                    ₦
                    {Number(transaction.amount).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                    })}
                  </td>

                  <td className="px-4 py-3">
                    {transaction.narration}
                  </td>

                  <td className="px-4 py-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                        transaction.status
                      )}`}
                    >
                      {transaction.status}
                    </span>
                  </td>

                  <td className="px-4 py-3">
                    {transaction.teller_name}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}