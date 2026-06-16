'use client';

import { useEffect, useState } from 'react';

interface Vault {
  id: string;
  totalBalance: number;
  lastUpdated: string;
  updatedBy: string | null;
}

interface Transaction {
  reference_number: string;
  transaction_type: string;
  amount: number;
  status: string;
  created_at: string;
}

export default function VaultBalance() {
  const [vault, setVault] = useState<Vault | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchVault();
  }, []);

  const fetchVault = async () => {
    try {
      const res = await fetch('/api/vault');

      if (!res.ok) {
        throw new Error('Failed to fetch vault');
      }

      const data = await res.json();

      setVault(data.vault);
      setTransactions(data.recentTransactions || []);
    } catch (error) {
      console.error('Vault error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow">
        <p className="text-gray-500">Loading vault data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* VAULT SUMMARY */}
      <div className="bg-white p-6 rounded-lg shadow">

        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-lg font-semibold">
              Vault Balance
            </h2>

            <p className="text-sm text-gray-500">
              Main cash vault overview
            </p>
          </div>

          <button
            onClick={fetchVault}
            className="text-sm bg-gray-100 px-3 py-1 rounded hover:bg-gray-200"
          >
            Refresh
          </button>
        </div>

        <div className="mt-6">
          <p className="text-3xl font-bold text-green-600">
            {vault && formatAmount(vault.totalBalance)}
          </p>

          <div className="mt-2 text-sm text-gray-500">
            <p>
              Last Updated:{' '}
              {vault?.lastUpdated
                ? new Date(vault.lastUpdated).toLocaleString()
                : 'N/A'}
            </p>

            <p>
              Updated By: {vault?.updatedBy || 'System'}
            </p>
          </div>
        </div>
      </div>

      {/* RECENT TRANSACTIONS */}
      <div className="bg-white p-6 rounded-lg shadow">

        <h3 className="text-lg font-semibold mb-4">
          Recent Vault Transactions
        </h3>

        <div className="overflow-x-auto">

          <table className="w-full text-sm">

            <thead className="bg-gray-100">
              <tr>
                <th className="text-left p-3">Ref</th>
                <th className="text-left p-3">Type</th>
                <th className="text-left p-3">Amount</th>
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Date</th>
              </tr>
            </thead>

            <tbody>
              {transactions.map((tx) => (
                <tr
                  key={tx.reference_number}
                  className="border-b hover:bg-gray-50"
                >
                  <td className="p-3 text-gray-600">
                    {tx.reference_number}
                  </td>

                  <td className="p-3 font-medium">
                    {tx.transaction_type}
                  </td>

                  <td className="p-3">
                    {formatAmount(Number(tx.amount))}
                  </td>

                  <td className="p-3">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${
                        tx.status === 'APPROVED'
                          ? 'bg-green-100 text-green-700'
                          : tx.status === 'PENDING'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {tx.status}
                    </span>
                  </td>

                  <td className="p-3 text-gray-500">
                    {new Date(tx.created_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>

          </table>

          {transactions.length === 0 && (
            <p className="text-center text-gray-500 py-4">
              No recent transactions
            </p>
          )}

        </div>
      </div>

    </div>
  );
}