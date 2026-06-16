import { NextResponse } from 'next/server';
import { TransactionModel, UserModel, VaultModel } from '@/lib/models';
import { verifyAuth } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const user = await verifyAuth(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { type, amount, reason } = await request.json();

    // Validate amount
    if (amount <= 0) {
      return NextResponse.json(
        { error: 'Amount must be greater than 0' },
        { status: 400 }
      );
    }

    // Validate teller has sufficient balance for CASH_IN
    if (type === 'CASH_IN') {
      const currentUser = await UserModel.findById(user.id);
      if (currentUser && currentUser.cash_balance < amount) {
        return NextResponse.json(
          { error: `Insufficient balance. Current balance: $${currentUser.cash_balance}` },
          { status: 400 }
        );
      }
    }

    // Validate vault has sufficient balance for CASH_OUT
    if (type === 'CASH_OUT') {
      const vaultBalance = await VaultModel.getBalance();
      if (vaultBalance < amount) {
        return NextResponse.json(
          { error: `Insufficient vault balance. Current vault: $${vaultBalance}` },
          { status: 400 }
        );
      }
    }

    // Get head cashier
    const headCashierQuery = await query(
      "SELECT id FROM users WHERE role = 'HEAD_CASHIER' AND is_active = true LIMIT 1"
    );
    const headCashier = headCashierQuery.rows[0];

    if (!headCashier) {
      return NextResponse.json(
        { error: 'No head cashier available' },
        { status: 400 }
      );
    }

    // Create transaction
    const transaction = await TransactionModel.create({
      type,
      amount,
      reason,
      senderId: user.id,
      receiverId: headCashier.id,
    });

    return NextResponse.json({ success: true, transaction });
  } catch (error) {
    console.error('Request failed:', error);
    return NextResponse.json(
      { error: 'Failed to create request' },
      { status: 500 }
    );
  }
}