import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/app/lib/auth'; // you will implement this

export async function GET() {
  try {
    const token = (await cookies()).get('token')?.value;

    if (!token) {
      return NextResponse.json(
        { user: null },
        { status: 401 }
      );
    }

    // Verify token & get user payload
    const user = await verifyToken(token);

    if (!user) {
      return NextResponse.json(
        { user: null },
        { status: 401 }
      );
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tellerId: user.tellerId ?? null,
        cashBalance: user.cashBalance ?? 0,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { user: null },
      { status: 500 }
    );
  }
}