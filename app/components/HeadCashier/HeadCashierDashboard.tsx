'use client';

import { useEffect, useState } from 'react';
import TransactionHistory from '../Common/TransactionHistory';

interface DashboardStats {
  todayWithdrawals: number;
  todayDeposits: number;
  pendingCount: number;
  vaultBalance: number;
  activeTellers: number;
}

interface Teller {
  id: string;
  name: string;
  email: string;
  tellerId: string;
  cashBalance: number;
  pendingRequests: number;
  isActive: boolean;
}

export default function HeadCashierDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [tellers, setTellers] = useState<Teller[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const [statsRes, tellersRes] = await Promise.all([
        fetch('/api/dashboard'),
        fetch('/api/tellers'),
      ]);

      const statsData = await statsRes.json();
      const tellersData = await tellersRes.json();

      setStats(statsData);
      setTellers(tellersData.tellers || []);
    } catch (error) {
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-gray-500">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">

      {/* HEADER */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">
          Head Cashier Dashboard
        </h1>

        <div className="text-sm text-gray-500">
          System Overview
        </div>
      </div>

      {/* STATS CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">

        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-500 text-sm">Vault Balance</p>
          <p className="text-xl font-bold">
            ₦{stats?.vaultBalance.toLocaleString()}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-500 text-sm">Today's Deposits</p>
          <p className="text-xl font-bold text-green-600">
            ₦{stats?.todayDeposits.toLocaleString()}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-500 text-sm">Today's Withdrawals</p>
          <p className="text-xl font-bold text-red-600">
            ₦{stats?.todayWithdrawals.toLocaleString()}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-500 text-sm">Pending Transactions</p>
          <p className="text-xl font-bold">
            {stats?.pendingCount}
          </p>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <p className="text-gray-500 text-sm">Active Tellers</p>
          <p className="text-xl font-bold">
            {stats?.activeTellers}
          </p>
        </div>

      </div>

      {/* TELLERS SECTION */}
      <div className="bg-white rounded-lg shadow p-4">
        <h2 className="text-lg font-semibold mb-4">
          Teller Overview
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">

            <thead className="bg-gray-100">
              <tr>
                <th className="text-left p-3">Name</th>
                <th className="text-left p-3">Teller ID</th>
                <th className="text-left p-3">Balance</th>
                <th className="text-left p-3">Pending</th>
                <th className="text-left p-3">Status</th>
              </tr>
            </thead>

            <tbody>
              {tellers.map((teller) => (
                <tr key={teller.id} className="border-b">
                  <td className="p-3">{teller.name}</td>
                  <td className="p-3">{teller.tellerId}</td>
                  <td className="p-3">
                    ₦{Number(teller.cashBalance).toLocaleString()}
                  </td>
                  <td className="p-3">
                    {teller.pendingRequests}
                  </td>
                  <td className="p-3">
                    {teller.isActive ? (
                      <span className="text-green-600 font-medium">
                        Active
                      </span>
                    ) : (
                      <span className="text-red-600 font-medium">
                        Disabled
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>
      </div>

      {/* TRANSACTION HISTORY */}
      <div>
        <TransactionHistory />
      </div>

    </div>
  );
}