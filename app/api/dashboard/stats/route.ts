import { NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import { query } from '@/lib/db';

export async function GET(request: Request) {
  try {
    // Verify logged-in user
    const user = await verifyAuth(request);

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const result = await query(
      `
      SELECT
        COALESCE((
          SELECT SUM(amount)
          FROM transactions
          WHERE status = 'APPROVED'
            AND transaction_type = 'CASH_OUT'
            AND DATE(created_at) = CURRENT_DATE
        ), 0) AS today_withdrawals,

        COALESCE((
          SELECT SUM(amount)
          FROM transactions
          WHERE status = 'APPROVED'
            AND transaction_type = 'CASH_IN'
            AND DATE(created_at) = CURRENT_DATE
        ), 0) AS today_deposits,

        (
          SELECT COUNT(*)::INT
          FROM transactions
          WHERE status = 'PENDING'
        ) AS pending_count,

        COALESCE((
          SELECT total_balance
          FROM vault
          WHERE id = 'vault_main'
        ), 0) AS vault_balance,

        (
          SELECT COUNT(*)::INT
          FROM users
          WHERE role = 'TELLER'
            AND is_active = TRUE
        ) AS active_tellers
      `
    );

    const stats = result.rows[0];

    return NextResponse.json({
      todayWithdrawals: Number(stats.today_withdrawals),
      todayDeposits: Number(stats.today_deposits),
      pendingCount: Number(stats.pending_count),
      vaultBalance: Number(stats.vault_balance),
      activeTellers: Number(stats.active_tellers),
    });

  } catch (error) {
    console.error('Dashboard Stats Error:', error);

    return NextResponse.json(
      { error: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    );
  }
}