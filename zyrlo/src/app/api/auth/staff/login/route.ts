import { NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { hospitalCode, staffId, otp } = await request.json();

    // Verification Logic (MOCKED for now)
    // In production, verify against `staff` table and validate OTP via MSG91/Gupshup
    if (!hospitalCode || !staffId || !otp) {
      return NextResponse.json({ error: 'Missing credentials' }, { status: 400 });
    }

    // Role differentiation (Mocked logic for demo IDs)
    let role: 'DOCTOR' | 'CLERK' = 'CLERK';
    if (staffId.startsWith('DOC-')) {
      role = 'DOCTOR';
    }

    // Sign JWT
    const token = signToken({
      userId: staffId,
      facilityId: hospitalCode,
      role
    });

    return NextResponse.json({
      success: true,
      token,
      staff: { staffId, role, facilityId: hospitalCode }
    });
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
