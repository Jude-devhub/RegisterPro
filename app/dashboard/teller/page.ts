'use client';

import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import TellerDashboard from '@/components/Teller/TellerDashboard';

export default function TellerPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  if (loading) {
    return <div className="text-center py-10">Loading...</div>;
  }

  if (!user) {
    router.push('/');
    return null;
  }

  if (user.role !== 'TELLER') {
    router.push(user.role === 'HEAD_CASHIER' ? '/dashboard/head-cashier' : '/');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Teller Dashboard</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Welcome back, {user.name} ({user.tellerId})
          </p>
        </div>
        
        <TellerDashboard />
      </div>
    </div>
  );
}