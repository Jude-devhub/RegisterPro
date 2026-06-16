import { NextResponse } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import { query } from '@/lib/db';

/**
 * GET /api/vault
 * Get vault information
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

    const vaultResult = await query(
      `
      SELECT
        v.id,
        v.total_balance,
        v.last_updated,
        u.name AS updated_by
      FROM vault v
      LEFT JOIN users u
        ON u.id = v.last_updated_by
      WHERE v.id = 'vault_main'
      `
    );

    if (vaultResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Vault not found' },
        { status: 404 }
      );
    }

    const transactionResult = await query(
      `
      SELECT
        reference_number,
        transaction_type,
        amount,
        status,
        created_at
      FROM transactions
      ORDER BY created_at DESC
      LIMIT 10
      `
    );

    return NextResponse.json({
      vault: {
        id: vaultResult.rows[0].id,
        totalBalance: Number(vaultResult.rows[0].total_balance),
        lastUpdated: vaultResult.rows[0].last_updated,
        updatedBy: vaultResult.rows[0].updated_by,
      },
      recentTransactions: transactionResult.rows.map((tx) => ({
        referenceNumber: tx.reference_number,
        transactionType: tx.transaction_type,
        amount: Number(tx.amount),
        status: tx.status,
        createdAt: tx.created_at,
      })),
    });

  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: 'Failed to fetch vault information' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/vault
 * Update vault balance (Admin only)
 */
export async function PUT(request: Request) {
  try {
    const user = await verifyAuth(request);

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only Admin can update vault balance.' },
        { status: 403 }
      );
    }

    const { amount } = await request.json();

    if (amount === undefined || Number(amount) < 0) {
      return NextResponse.json(
        { error: 'Invalid amount.' },
        { status: 400 }
      );
    }

    const result = await query(
      `
      UPDATE vault
      SET
        total_balance = $1,
        last_updated = CURRENT_TIMESTAMP,
        last_updated_by = $2
      WHERE id = 'vault_main'
      RETURNING *
      `,
      [amount, user.id]
    );

    return NextResponse.json({
      success: true,
      vault: {
        id: result.rows[0].id,
        totalBalance: Number(result.rows[0].total_balance),
        lastUpdated: result.rows[0].last_updated,
      },
    });

  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: 'Failed to update vault.' },
      { status: 500 }
    );
  }
}