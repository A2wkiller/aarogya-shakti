import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

export async function PUT(request: Request) {
  try {
    const { doctorId, facilityId, status, returnTimeStr } = await request.json();

    if (!doctorId || !facilityId || !status) {
       return NextResponse.json({ error: 'Missing required status data' }, { status: 400 });
    }

    const supabase = createServiceClient();
    
    // Updates the doctor's record from schema (status column)
    const { data: updateDoc, error: docError } = await supabase
      .from('doctors')
      .update({
        status,
        away_reason: status !== 'in' ? status : null,
        estimated_return: returnTimeStr ? new Date(returnTimeStr).toISOString() : null,
        checked_in_at: new Date().toISOString()
      })
      .eq('id', doctorId)
      .eq('facility_id', facilityId)
      .select()
      .single();

    if (docError) throw docError;

    // Optional: Log to audit_log
    // ...

    return NextResponse.json({ success: true, doctor: updateDoc });
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
