import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { verifyAuth } from '@/lib/auth';
import { query } from '@/lib/db';

/**
 * GET /api/tellers
 * Fetch all tellers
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

    if (
      user.role !== 'HEAD_CASHIER' &&
      user.role !== 'ADMIN'
    ) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    const result = await query(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.teller_id,
        u.cash_balance,
        u.created_at,
        u.last_login,
        u.is_active,
        COUNT(t.id) AS pending_requests
      FROM users u
      LEFT JOIN transactions t
        ON t.sender_id = u.id
       AND t.status = 'PENDING'
      WHERE u.role = 'TELLER'
      GROUP BY
        u.id,
        u.name,
        u.email,
        u.teller_id,
        u.cash_balance,
        u.created_at,
        u.last_login,
        u.is_active
      ORDER BY u.name
    `);

    return NextResponse.json({
      tellers: result.rows.map((row) => ({
        id: row.id,
        name: row.name,
        email: row.email,
        tellerId: row.teller_id,
        cashBalance: Number(row.cash_balance),
        pendingRequests: Number(row.pending_requests),
        lastLogin: row.last_login,
        isActive: row.is_active,
        createdAt: row.created_at,
      })),
    });

  } catch (error) {
    console.error('Failed to fetch tellers:', error);

    return NextResponse.json(
      { error: 'Failed to fetch tellers' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/tellers
 * Create a new teller
 */
export async function POST(request: Request) {
  try {
    const currentUser = await verifyAuth(request);

    if (!currentUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (
      currentUser.role !== 'HEAD_CASHIER' &&
      currentUser.role !== 'ADMIN'
    ) {
      return NextResponse.json(
        { error: 'Access denied' },
        { status: 403 }
      );
    }

    const {
      name,
      email,
      password,
      tellerId
    } = await request.json();

    if (!name || !email || !password || !tellerId) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    const existingUser = await query(
      `
      SELECT id
      FROM users
      WHERE email = $1
         OR teller_id = $2
      `,
      [email, tellerId]
    );

    if (existingUser.rows.length > 0) {
      return NextResponse.json(
        {
          error: 'Email or Teller ID already exists',
        },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(
      password,
      10
    );

    const result = await query(
      `
      INSERT INTO users (
        email,
        name,
        password_hash,
        role,
        teller_id,
        cash_balance
      )
      VALUES (
        $1,
        $2,
        $3,
        'TELLER',
        $4,
        0
      )
      RETURNING
        id,
        name,
        email,
        teller_id,
        role,
        cash_balance,
        created_at
      `,
      [
        email.toLowerCase(),
        name,
        passwordHash,
        tellerId,
      ]
    );

    return NextResponse.json(
      {
        success: true,
        teller: {
          ...result.rows[0],
          cashBalance: Number(
            result.rows[0].cash_balance
          ),
        },
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('Failed to create teller:', error);

    return NextResponse.json(
      { error: 'Failed to create teller' },
      { status: 500 }
    );
  }
}