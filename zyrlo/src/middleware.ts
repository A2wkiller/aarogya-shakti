import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';

export function middleware(request: NextRequest) {
  const token = request.headers.get('Authorization')?.split(' ')[1];

  // Protect /api/queue routes
  if (request.nextUrl.pathname.startsWith('/api/queue')) {
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized: Missing token' }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Unauthorized: Invalid token' }, { status: 401 });
    }

    // Role-based protection: Optional: restrict some routes based on role
    // For now, allow both PATIENT and STAFF/DOCTOR to access queue data
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/queue/:path*'],
};
