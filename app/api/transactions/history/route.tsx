import { NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import { query } from '@/lib/db';

/**
 * GET /api/transactions
 * Fetch all transactions (role-based can be added later)
 */
export async function GET(request: Request) {
  try {
    const user = await verifyAuth(request);

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const result = await query(`
      SELECT
        t.id,
        t.transaction_type,
        t.amount,
        t.status,
        t.reason,
        t.notes,
        t.reference_number,
        t.created_at,
        t.processed_at,

        sender.name AS sender_name,
        receiver.name AS receiver_name,
        approver.name AS approved_by

      FROM transactions t

      LEFT JOIN users sender
        ON sender.id = t.sender_id

      LEFT JOIN users receiver
        ON receiver.id = t.receiver_id

      LEFT JOIN users approver
        ON approver.id = t.approved_by_id

      ORDER BY t.created_at DESC
    `);

    return NextResponse.json(result.rows);

  } catch (error) {
    console.error('GET /transactions error:', error);

    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    );
  }
}