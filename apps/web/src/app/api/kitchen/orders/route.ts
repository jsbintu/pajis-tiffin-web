import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
import { auth } from '@/auth/config';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = (session as any).accessToken || session.user.id;
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get('status') || '';
    const limit = searchParams.get('limit') || '100';

    const queryParams = new URLSearchParams();
    if (status) queryParams.set('status', status);
    queryParams.set('limit', limit);

    const response = await fetch(
      `${API_URL}/kitchen/orders?${queryParams.toString()}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch orders');
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Kitchen orders error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}
