'use client';

import { useAuth } from '@/app/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import HeadCashierDashboard from '@/app/components/HeadCashier/HeadCashierDashboard';

export default function HeadCashierPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (!user) {
        router.replace('/');
        return;
      }

      if (user.role !== 'HEAD_CASHIER') {
        router.replace('/dashboard/teller');
      }
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="text-center py-10">
        Loading...
      </div>
    );
  }

  // Prevent UI flash before redirect
  if (!user || user.role !== 'HEAD_CASHIER') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">

        <div className="mb-8">
          <h1 className="text-3xl font-bold">
            Head Cashier Dashboard
          </h1>

          <p className="text-gray-600 dark:text-gray-400">
            Welcome back, {user.name}
          </p>
        </div>

        <HeadCashierDashboard />

      </div>
    </div>
  );
}