-- ===============================================
-- ZYRLO PostgreSQL Schema
-- ===============================================

-- Enable pgcrypto for UUID generation and hashing
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enable Row Level Security (RLS) across the board later

-- ===============================================
-- 1. FACILITIES TABLE
-- ===============================================
CREATE TABLE facilities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR UNIQUE NOT NULL,
    name VARCHAR NOT NULL,
    city VARCHAR,
    state VARCHAR,
    phone VARCHAR,
    address TEXT,
    pincode VARCHAR,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===============================================
-- 2. DOCTORS TABLE
-- ===============================================
CREATE TABLE doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id VARCHAR UNIQUE NOT NULL,
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    name VARCHAR NOT NULL,
    department VARCHAR NOT NULL,
    cabin VARCHAR,
    mobile VARCHAR UNIQUE,
    mobile_registered_by VARCHAR,
    specialization VARCHAR,
    avg_consult_mins DECIMAL DEFAULT 15.0,
    status VARCHAR DEFAULT 'in', -- 'in', 'away_operation', 'away_emergency', 'break', 'ended'
    away_reason VARCHAR,         -- 'operation', 'emergency', 'lunch_break', 'short_break', 'end_of_day'
    estimated_return TIMESTAMPTZ,
    checked_in_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===============================================
-- 3. PATIENTS TABLE
-- ===============================================
CREATE TABLE patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mobile VARCHAR UNIQUE NOT NULL,
    name VARCHAR NOT NULL,
    age INTEGER NOT NULL,
    blood_group VARCHAR,
    abha_id VARCHAR UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_visit TIMESTAMPTZ
);

-- ===============================================
-- 4. TOKENS TABLE
-- ===============================================
CREATE TABLE tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    token_number INTEGER NOT NULL,
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES doctors(id) ON DELETE CASCADE,
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    status VARCHAR DEFAULT 'waiting', -- 'waiting', 'called', 'inside', 'done', 'skipped', 'emergency'
    slot_time TIMESTAMPTZ NOT NULL,
    booked_at TIMESTAMPTZ DEFAULT NOW(),
    checked_in BOOLEAN DEFAULT FALSE,
    is_emergency BOOLEAN DEFAULT FALSE,
    emergency_reason VARCHAR,
    no_show BOOLEAN DEFAULT FALSE,
    fee_paid INTEGER DEFAULT 0,
    payment_id VARCHAR,
    razorpay_order_id VARCHAR,
    ai_predicted_wait INTEGER,
    ai_eta TIMESTAMPTZ,
    ai_noshow_probability DECIMAL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===============================================
-- 5. AUDIT LOG TABLE (APPEND ONLY)
-- ===============================================
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    facility_id UUID REFERENCES facilities(id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    action VARCHAR NOT NULL,
    staff_id VARCHAR NOT NULL,
    patient_mobile_hash VARCHAR,
    token_id UUID REFERENCES tokens(id) ON DELETE SET NULL,
    details TEXT NOT NULL,
    ip_address INET,
    prev_hash VARCHAR,
    current_hash VARCHAR
);

-- Deny updates/deletes completely at the DB level
CREATE RULE deny_audit_update AS ON UPDATE TO audit_log DO INSTEAD NOTHING;
CREATE RULE deny_audit_delete AS ON DELETE TO audit_log DO INSTEAD NOTHING;

-- Trigger to calculate the unforgeable hash linked list
CREATE OR REPLACE FUNCTION set_audit_hash()
RETURNS TRIGGER AS $$
DECLARE
    previous_hash VARCHAR;
BEGIN
    -- Get the hash of the exact last inserted row chronologically for this facility
    SELECT current_hash INTO previous_hash 
    FROM audit_log 
    WHERE facility_id = NEW.facility_id 
    ORDER BY timestamp DESC LIMIT 1;
    
    NEW.prev_hash := COALESCE(previous_hash, '0000000000000000000000000000000000000000000000000000000000000000');
    -- encode(digest('data', 'sha256'), 'hex')
    NEW.current_hash := encode(digest(NEW.prev_hash || NEW.details || NEW.timestamp::text, 'sha256'), 'hex');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_hash_trigger
BEFORE INSERT ON audit_log
FOR EACH ROW EXECUTE FUNCTION set_audit_hash();

-- ===============================================
-- 6. QUEUE METRICS TABLE
-- ===============================================
CREATE TABLE queue_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    doctor_id UUID REFERENCES doctors(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    hour_of_day INTEGER NOT NULL,
    avg_consult_mins DECIMAL DEFAULT 0,
    total_patients INTEGER DEFAULT 0,
    no_show_count INTEGER DEFAULT 0,
    disruption_count INTEGER DEFAULT 0,
    actual_vs_predicted_diff DECIMAL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(doctor_id, date, hour_of_day)
);

-- Trigger to upsert queue_metrics after an INSERT on tokens
CREATE OR REPLACE FUNCTION update_queue_metrics()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO queue_metrics (doctor_id, date, hour_of_day, total_patients, created_at)
    VALUES (
        NEW.doctor_id, 
        CURRENT_DATE, 
        EXTRACT(HOUR FROM NEW.created_at), 
        1, 
        NOW()
    )
    ON CONFLICT (doctor_id, date, hour_of_day) 
    DO UPDATE SET total_patients = queue_metrics.total_patients + 1;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_queue_metrics_trigger
AFTER INSERT ON tokens
FOR EACH ROW EXECUTE FUNCTION update_queue_metrics();

-- ===============================================
-- 7. PRESCRIPTIONS TABLE
-- ===============================================
CREATE TABLE prescriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES doctors(id) ON DELETE CASCADE,
    token_id UUID REFERENCES tokens(id) ON DELETE SET NULL,
    diagnosis VARCHAR NOT NULL,
    drugs JSONB NOT NULL,
    notes TEXT,
    pdf_url VARCHAR,
    whatsapp_delivered BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===============================================
-- 8. HEALTH CONDITIONS TABLE
-- ===============================================
CREATE TABLE health_conditions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    condition_name VARCHAR NOT NULL,
    diagnosed_at TIMESTAMPTZ,
    is_active BOOLEAN DEFAULT TRUE,
    notes TEXT
);

-- ===============================================
-- 9. LAB REPORTS TABLE
-- ===============================================
CREATE TABLE lab_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    doctor_id UUID REFERENCES doctors(id) ON DELETE SET NULL,
    test_name VARCHAR NOT NULL,
    result_date DATE NOT NULL,
    raw_image_url VARCHAR,
    extracted_values JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===============================================
-- 10. NOTIFICATIONS TABLE
-- ===============================================
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
    token_id UUID REFERENCES tokens(id) ON DELETE SET NULL,
    channel VARCHAR NOT NULL, -- 'sms', 'whatsapp', 'push'
    message TEXT NOT NULL,
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    delivered BOOLEAN DEFAULT FALSE,
    type VARCHAR
);

-- ===============================================
-- INDEXES
-- ===============================================
CREATE INDEX idx_tokens_doctor_status ON tokens(doctor_id, status);
CREATE INDEX idx_tokens_patient ON tokens(patient_id, created_at DESC);
CREATE INDEX idx_tokens_slot ON tokens(doctor_id, slot_time);
CREATE INDEX idx_queue_metrics_doctor_date ON queue_metrics(doctor_id, date DESC);
CREATE INDEX idx_audit_facility_time ON audit_log(facility_id, timestamp DESC);
CREATE INDEX idx_health_conditions_patient ON health_conditions(patient_id, is_active);

-- ===============================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ===============================================

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE health_conditions ENABLE ROW LEVEL SECURITY;

-- Patients table RLS: Select/Update own rows
CREATE POLICY patient_select_own ON patients FOR SELECT USING (auth.uid() = id);
CREATE POLICY patient_update_own ON patients FOR UPDATE USING (auth.uid() = id);

-- Tokens table RLS 
-- 1. Patient sees their own.
CREATE POLICY token_patient_select ON tokens FOR SELECT USING (auth.uid() = patient_id);
-- 2. Doctor sees their own tokens mapped by doctor_id (Assuming clerk logic assigns auth.uid() based on their ID)
CREATE POLICY token_doctor_select ON tokens FOR SELECT USING (auth.uid() = doctor_id);
-- 3. Clerk sees all tokens in facility.
CREATE POLICY token_clerk_select ON tokens FOR SELECT USING (
    facility_id IN (SELECT facility_id FROM staff WHERE id = auth.uid())
);

-- Audit Log RLS
-- INSERT restricted to service role implicitly, SELECT for admin mapping
CREATE POLICY audit_admin_select ON audit_log FOR SELECT USING (
    EXISTS (SELECT 1 FROM staff WHERE id = auth.uid() AND role = 'admin')
);

-- Prescriptions RLS
CREATE POLICY rx_patient_select ON prescriptions FOR SELECT USING (auth.uid() = patient_id);
CREATE POLICY rx_doctor_select ON prescriptions FOR SELECT USING (auth.uid() = doctor_id);

-- Health Conditions RLS
CREATE POLICY hc_patient_select ON health_conditions FOR SELECT USING (auth.uid() = patient_id);
CREATE POLICY hc_doctor_select ON health_conditions FOR SELECT USING (
    EXISTS (SELECT 1 FROM tokens WHERE tokens.patient_id = health_conditions.patient_id AND tokens.doctor_id = auth.uid() AND tokens.status IN ('inside', 'called', 'waiting'))
);
