import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth/config';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const token = (session as any).accessToken || session.user.id;

    const response = await fetch(
      `${API_URL}/delivery/${params.id}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch delivery details');
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Delivery details error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch delivery details' },
      { status: 500 }
    );
  }
}
