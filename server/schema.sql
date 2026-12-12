-- Aarogya Shakti queue schema (Postgres / Supabase)
-- Run this once in the Supabase SQL editor before pointing the API at it.
--
-- Access model: every table has Row Level Security enabled with no policy for
-- anon or authenticated roles, so the anon key can read nothing. All access
-- goes through the API routes, which use the service-role key (RLS bypass) and
-- enforce the caller's role in code. If you later want browser-side reads,
-- add explicit policies for them here.

create extension if not exists "pgcrypto";

create table if not exists facilities (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  city text,
  created_at timestamptz not null default now()
);

create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references facilities(id) on delete cascade,
  staff_id text not null,
  name text not null,
  role text not null check (role in ('DOCTOR', 'CLERK')),
  doctor_id uuid,
  mobile text,
  created_at timestamptz not null default now(),
  unique (facility_id, staff_id)
);

create table if not exists doctors (
  id uuid primary key default gen_random_uuid(),
  facility_id uuid not null references facilities(id) on delete cascade,
  staff_id text not null,
  name text not null,
  department text not null,
  cabin text,
  status text not null default 'in' check (status in ('in','away_operation','away_emergency','break','ended')),
  away_reason text,
  estimated_return timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists patients (
  id uuid primary key default gen_random_uuid(),
  mobile text unique not null,
  name text not null,
  age integer not null default 0,
  blood_group text,
  allergies text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists tokens (
  id uuid primary key default gen_random_uuid(),
  token_number integer not null,
  patient_id text not null,
  patient_name text not null,
  facility_id uuid not null references facilities(id) on delete cascade,
  doctor_id uuid not null references doctors(id) on delete cascade,
  slot_time timestamptz not null default now(),
  status text not null default 'waiting' check (status in ('waiting','called','inside','done','skipped')),
  is_emergency boolean not null default false,
  emergency_reason text,
  checked_in boolean not null default false,
  priority integer not null default 0,
  created_at timestamptz not null default now(),
  unique (facility_id, doctor_id, token_number, created_at)
);

create index if not exists tokens_queue_idx on tokens (facility_id, doctor_id, status, priority desc, token_number);

create table if not exists otp_codes (
  key text primary key,
  code_hash text not null,
  expires_at timestamptz not null,
  attempts integer not null default 0,
  created_at timestamptz not null default now(),
  last_sent_at timestamptz not null default now(),
  sends_this_hour integer not null default 1,
  hour_started_at timestamptz not null default now()
);

create table if not exists health_conditions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  label text not null,
  noted_at timestamptz not null default now()
);

create table if not exists prescriptions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  doctor_name text not null,
  items jsonb not null default '[]'::jsonb,
  issued_at timestamptz not null default now()
);

-- Token numbers are claimed per doctor per day, not counted client side.
create table if not exists token_sequences (
  facility_id uuid not null,
  doctor_id uuid not null,
  day date not null,
  last_number integer not null default 0,
  primary key (facility_id, doctor_id, day)
);

create or replace function claim_token_number(p_facility uuid, p_doctor uuid)
returns integer
language plpgsql
as $$
declare
  claimed integer;
begin
  insert into token_sequences (facility_id, doctor_id, day, last_number)
  values (p_facility, p_doctor, current_date, 1)
  on conflict (facility_id, doctor_id, day)
  do update set last_number = token_sequences.last_number + 1
  returning last_number into claimed;
  return claimed;
end;
$$;

-- inside -> done, called -> inside, next waiting -> called, in one transaction.
create or replace function advance_queue(p_facility uuid, p_doctor uuid)
returns setof tokens
language plpgsql
as $$
begin
  return query
    with current_row as (
      update tokens set status = 'done'
      where id = (
        select id from tokens
        where facility_id = p_facility and doctor_id = p_doctor and status = 'inside'
        order by priority desc, token_number asc limit 1
      )
      returning tokens.*
    ),
    called_row as (
      update tokens set status = 'inside'
      where id = (
        select id from tokens
        where facility_id = p_facility and doctor_id = p_doctor and status = 'called'
        order by priority desc, token_number asc limit 1
      )
      returning tokens.*
    ),
    next_row as (
      update tokens set status = 'called'
      where id = (
        select t.id from tokens t
        where t.facility_id = p_facility and t.doctor_id = p_doctor and t.status = 'waiting'
          and not exists (
            select 1 from tokens c
            where c.facility_id = p_facility and c.doctor_id = p_doctor and c.status = 'called'
          )
        order by t.priority desc, t.token_number asc limit 1
      )
      returning tokens.*
    )
    select * from current_row
    union all select * from called_row
    union all select * from next_row;
end;
$$;

-- Deny by default. The service role bypasses RLS; anon and authenticated do not.
alter table facilities enable row level security;
alter table staff enable row level security;
alter table doctors enable row level security;
alter table patients enable row level security;
alter table tokens enable row level security;
alter table otp_codes enable row level security;
alter table health_conditions enable row level security;
alter table prescriptions enable row level security;
alter table token_sequences enable row level security;
