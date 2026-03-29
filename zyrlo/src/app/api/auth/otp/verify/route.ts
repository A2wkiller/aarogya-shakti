import { NextResponse } from 'next/server';
import { signToken } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { mobile, otp, name, age } = await request.json();

    // Mock verification for now (accept any 6-digit OTP)
    if (!otp || otp.length !== 6) {
      return NextResponse.json({ error: 'Invalid OTP format' }, { status: 400 });
    }

    // Sign JWT
    // In a real app, generate/retrieve UUID from database
    const token = signToken({
      userId: mobile, // Using mobile as userId for now
      role: 'PATIENT',
      name: name || 'Patient'
    });

    return NextResponse.json({
      success: true,
      token,
      profile: { mobile, name, age }
    });
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
