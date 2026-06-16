import { NextResponse } from 'next/server';
import { TransactionModel } from '@/lib/models';
import { verifyAuth } from '@/lib/auth';
import { query } from '@/lib/db';

export async function POST(request: Request) {
  try {
    const user = await verifyAuth(request);
    
    // Check if user is head cashier
    if (!user || user.role !== 'HEAD_CASHIER') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { transactionId, approved, notes } = await request.json();

    if (!transactionId) {
      return NextResponse.json(
        { error: 'Transaction ID required' },
        { status: 400 }
      );
    }

    if (approved) {
      // Use stored procedure for approval
      const result = await TransactionModel.approveWithProcedure(
        transactionId,
        user.id,
        notes
      );

      if (!result.success) {
        return NextResponse.json(
          { error: result.message },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        message: result.message,
        newSenderBalance: result.new_sender_balance,
        newVaultBalance: result.new_vault_balance,
      });
    } else {
      // Reject transaction
      await query(
        `UPDATE transactions 
         SET status = 'REJECTED',
             approved_by_id = $1,
             processed_at = CURRENT_TIMESTAMP,
             notes = COALESCE($2, notes)
         WHERE id = $3 AND status = 'PENDING'`,
        [user.id, notes, transactionId]
      );

      return NextResponse.json({
        success: true,
        message: 'Transaction rejected',
      });
    }
  } catch (error) {
    console.error('Approval failed:', error);
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500 }
    );
  }
}