'use client';

import { useEffect, useState } from 'react';

interface TellerBalanceData {
  id: string;
  name: string;
  tellerId: string;
  cashBalance: number;
  lastLogin: string | null;
}

interface TransactionSummary {
  totalCashIn: number;
  totalCashOut: number;
  pendingCount: number;
}

export default function TellerBalance() {
  const [teller, setTeller] = useState<TellerBalanceData | null>(null);
  const [summary, setSummary] = useState<TransactionSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTellerData();
  }, []);

  const fetchTellerData = async () => {
    try {
      const res = await fetch('/api/teller/me');

      if (!res.ok) {
        throw new Error('Failed to fetch teller data');
      }

      const data = await res.json();

      setTeller(data.teller);
      setSummary(data.summary);
    } catch (error) {
      console.error('Teller balance error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatMoney = (value: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(value);
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow">
        <p className="text-gray-500">Loading your account...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* TELLER BALANCE CARD */}
      <div className="bg-white p-6 rounded-lg shadow">

        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-lg font-semibold">
              Teller Account
            </h2>

            <p className="text-sm text-gray-500">
              Personal cash balance overview
            </p>
          </div>

          <span className="text-sm bg-blue-100 text-blue-700 px-3 py-1 rounded-full">
            {teller?.tellerId}
          </span>
        </div>

        <div className="mt-6">
          <p className="text-3xl font-bold text-green-600">
            {teller && formatMoney(teller.cashBalance)}
          </p>

          <p className="text-sm text-gray-500 mt-2">
            Welcome, {teller?.name}
          </p>
        </div>
      </div>

      {/* TRANSACTION SUMMARY */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Total Cash In</p>
          <p className="text-xl font-bold text-green-600">
            {summary && formatMoney(summary.totalCashIn)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Total Cash Out</p>
          <p className="text-xl font-bold text-red-600">
            {summary && formatMoney(summary.totalCashOut)}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-sm text-gray-500">Pending Requests</p>
          <p className="text-xl font-bold">
            {summary?.pendingCount}
          </p>
        </div>

      </div>

      {/* LAST LOGIN INFO */}
      <div className="bg-white p-4 rounded-lg shadow text-sm text-gray-600">
        Last login:{' '}
        {teller?.lastLogin
          ? new Date(teller.lastLogin).toLocaleString()
          : 'No record'}
      </div>

    </div>
  );
}