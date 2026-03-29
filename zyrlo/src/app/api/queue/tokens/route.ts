import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

// GET: Current queue tokens for a facility/doctor
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const facilityId = searchParams.get('facilityId');
    const doctorId = searchParams.get('doctorId');

    if (!facilityId) {
      return NextResponse.json({ error: 'Facility ID is required' }, { status: 400 });
    }

    const supabase = createServiceClient();
    
    let query = supabase
      .from('tokens')
      .select('id, token_number, patient_name, slot_time, status, is_emergency')
      .eq('facility_id', facilityId);

    if (doctorId) {
      query = query.eq('doctor_id', doctorId);
    }

    const { data: tokens, error } = await query
      .order('token_number', { ascending: true })
      .not('status', 'in', '("done", "skipped")');

    if (error) throw error;

    return NextResponse.json({ success: true, tokens: tokens || [] });
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST: Create a new walk-in or appointment token
export async function POST(request: Request) {
  try {
    const { patientId, patientName, facilityId, doctorId, isEmergency, reason } = await request.json();

    if (!patientId || !facilityId || !doctorId) {
      return NextResponse.json({ error: 'Missing required token data' }, { status: 400 });
    }

    const supabase = createServiceClient();

    // 1. Get next token number for this doctor/facility/day
    // (In a real implementation, avoid races by using a DB trigger or sequence)
    const { data: currentTokens } = await supabase
      .from('tokens')
      .select('token_number')
      .eq('doctor_id', doctorId)
      .eq('facility_id', facilityId)
      .gte('created_at', new Date().toISOString().split('T')[0]);

    const nextTokenNumber = (currentTokens?.length || 0) + 1;

    // 2. Insert token
    const { data: token, error } = await supabase
      .from('tokens')
      .insert({
        token_number: nextTokenNumber,
        patient_id: patientId,
        patient_name: patientName,
        facility_id: facilityId,
        doctor_id: doctorId,
        is_emergency: !!isEmergency,
        emergency_reason: reason,
        slot_time: new Date().toISOString(), // In real app, calculate based on queue
        status: 'waiting'
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, token });
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
