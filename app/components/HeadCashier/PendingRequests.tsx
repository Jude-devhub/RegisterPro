'use client';

import { useState, useEffect } from 'react';
import { Transaction } from '@/types';
import { FaCheck, FaTimes, FaClock } from 'react-icons/fa';
import toast from 'react-hot-toast';

export default function PendingRequests() {
  const [requests, setRequests] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    fetchRequests();
    // Poll for new requests every 5 seconds
    const interval = setInterval(fetchRequests, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchRequests = async () => {
    try {
      const response = await fetch('/api/transactions/pending');
      const data = await response.json();
      setRequests(data.transactions);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApproval = async (transactionId: string, approved: boolean, notes?: string) => {
    setProcessingId(transactionId);
    try {
      const response = await fetch('/api/transactions/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId, approved, notes }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error);
      }

      toast.success(approved ? 'Request approved!' : 'Request rejected');
      await fetchRequests();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return <div className="text-center py-10">Loading requests...</div>;
  }

  if (requests.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 text-center">
        <FaClock className="text-4xl text-gray-400 mx-auto mb-4" />
        <p className="text-gray-500">No pending requests</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
      <div className="p-6 border-b dark:border-gray-700">
        <h3 className="text-xl font-bold">Pending Requests ({requests.length})</h3>
      </div>
      
      <div className="divide-y dark:divide-gray-700">
        {requests.map((req) => (
          <div key={req.id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-sm font-semibold ${
                  req.type === 'CASH_OUT' 
                    ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                    : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                }`}>
                  {req.type === 'CASH_OUT' ? 'Withdrawal' : 'Deposit'}
                </span>
                <p className="text-2xl font-bold mt-2">
                  ${req.amount.toLocaleString()}
                </p>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  Teller: {req.sender?.name} ({req.sender?.tellerId})
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Reason: {req.reason}
                </p>
              </div>
              
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    const notes = prompt('Add notes (optional):');
                    handleApproval(req.id, true, notes || undefined);
                  }}
                  disabled={processingId === req.id}
                  className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  <FaCheck /> Approve
                </button>
                <button
                  onClick={() => {
                    const notes = prompt('Reason for rejection:');
                    if (notes) handleApproval(req.id, false, notes);
                  }}
                  disabled={processingId === req.id}
                  className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  <FaTimes /> Reject
                </button>
              </div>
            </div>
            
            <div className="text-sm text-gray-500">
              Requested: {new Date(req.createdAt).toLocaleString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}