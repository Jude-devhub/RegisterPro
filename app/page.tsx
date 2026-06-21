'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {User} from '@/app/types/index'

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  
  const router = useRouter();
  // Simulate fetching user from context or global state
  useEffect(() => {
    // Replace with actual user fetching logic
    const fetchUser = async () => {
      // Simulate API call to get current user
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const userData = await response.json();
        setUser(userData);
      }

    };
    fetchUser();
  }, []);

  //Redirect if already logged in
useEffect(() => {
  if (user) {
    router.replace(
      user.role === 'HEAD_CASHIER'
        ? '/dashboard/head-cashier'
        : '/dashboard/teller'
    );
  }
}, [user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      //await login(email, password);
      alert(`Logged in as with role completely bypassing authentication for demo purposes.`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary to-secondary">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Vault Cash Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Login to your account
          </p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block mb-2 font-semibold text-gray-700 dark:text-gray-300">
              Email
            </label>
            <div className="relative">
             
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700"
                placeholder="teller@bank.com"
                required
              />
            </div>
          </div>
          
          <div>
            <label className="block mb-2 font-semibold text-gray-700 dark:text-gray-300">
              Password
            </label>
            <div className="relative">
              
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary dark:bg-gray-700"
                placeholder="••••••••"
                required
              />
            </div>
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-primary to-secondary text-white rounded-lg hover:shadow-lg transition-all disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        
        {/* Demo credentials */}
        <div className="mt-6 p-4 bg-gray-100 dark:bg-gray-700 rounded-lg">
          <p className="text-sm font-semibold mb-2">Demo Credentials:</p>
          <p className="text-sm">Teller: teller@bank.com / password123</p>
          <p className="text-sm">Head Cashier: head@bank.com / password123</p>
        </div>
      </div>
    </div>
  );
}