'use client';

import { useEffect, useState } from 'react';

interface Teller {
  id: string;
  name: string;
  email: string;
  tellerId: string;
  cashBalance: number;
  pendingRequests: number;
  isActive: boolean;
  lastLogin: string | null;
}

export default function TellerManagement() {
  const [tellers, setTellers] = useState<Teller[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTellers();
  }, []);

  const fetchTellers = async () => {
    try {
      const res = await fetch('/api/tellers');

      if (!res.ok) {
        throw new Error('Failed to load tellers');
      }

      const data = await res.json();
      setTellers(data.tellers || []);
    } catch (err) {
      setError('Unable to fetch tellers');
    } finally {
      setLoading(false);
    }
  };

  const toggleTellerStatus = async (id: string, currentStatus: boolean) => {
    try {
      // NOTE: You will need to create this API later:
      // PATCH /api/tellers/:id

      const res = await fetch(`/api/tellers/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          isActive: !currentStatus,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to update teller');
      }

      // update UI locally
      setTellers((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, isActive: !currentStatus }
            : t
        )
      );
    } catch (err) {
      alert('Failed to update teller status');
    }
  };

  if (loading) {
    return (
      <div className="p-4 text-gray-500">
        Loading tellers...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-red-600">
        {error}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-4">

      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold">
          Teller Management
        </h2>

        <button
          onClick={fetchTellers}
          className="text-sm bg-gray-100 px-3 py-1 rounded hover:bg-gray-200"
        >
          Refresh
        </button>
      </div>

      <div className="overflow-x-auto">

        <table className="w-full text-sm">

          <thead className="bg-gray-100">
            <tr>
              <th className="text-left p-3">Name</th>
              <th className="text-left p-3">Teller ID</th>
              <th className="text-left p-3">Email</th>
              <th className="text-left p-3">Balance</th>
              <th className="text-left p-3">Pending</th>
              <th className="text-left p-3">Last Login</th>
              <th className="text-left p-3">Status</th>
              <th className="text-left p-3">Action</th>
            </tr>
          </thead>

          <tbody>
            {tellers.map((teller) => (
              <tr
                key={teller.id}
                className="border-b hover:bg-gray-50"
              >

                <td className="p-3 font-medium">
                  {teller.name}
                </td>

                <td className="p-3">
                  {teller.tellerId}
                </td>

                <td className="p-3 text-gray-600">
                  {teller.email}
                </td>

                <td className="p-3">
                  ₦{Number(teller.cashBalance).toLocaleString()}
                </td>

                <td className="p-3">
                  {teller.pendingRequests}
                </td>

                <td className="p-3 text-gray-500">
                  {teller.lastLogin
                    ? new Date(teller.lastLogin).toLocaleString()
                    : 'Never'}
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

                <td className="p-3">
                  <button
                    onClick={() =>
                      toggleTellerStatus(
                        teller.id,
                        teller.isActive
                      )
                    }
                    className={`px-3 py-1 rounded text-xs font-semibold ${
                      teller.isActive
                        ? 'bg-red-100 text-red-700 hover:bg-red-200'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}
                  >
                    {teller.isActive
                      ? 'Disable'
                      : 'Enable'}
                  </button>
                </td>

              </tr>
            ))}
          </tbody>

        </table>

        {tellers.length === 0 && (
          <div className="text-center py-6 text-gray-500">
            No tellers found
          </div>
        )}

      </div>
    </div>
  );
}