-- Extensions for UUID, text search, and vector search
create extension if not exists "uuid-ossp" with schema public;
create extension if not exists pg_trgm with schema public;
create extension if not exists vector with schema public;

-- Reusable updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Master Problems
create table if not exists public.problems (
  problem_id uuid primary key default gen_random_uuid(),
  problem_code text not null unique,
  problem_name text not null,
  system_category text not null,
  severity_level text not null check (severity_level in ('Low','Medium','High','Critical')),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_problems_set_updated_at
before update on public.problems
for each row
execute function public.set_updated_at();

-- 2. Symptoms
create table if not exists public.symptoms (
  symptom_id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems(problem_id) on delete cascade,
  symptom_description text not null,
  symptom_type text,
  occurrence_condition text,
  frequency text
);

-- 3. DTC Codes
create table if not exists public.dtc_codes (
  dtc_id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems(problem_id) on delete cascade,
  dtc_code text not null,
  dtc_type text,
  dtc_description text,
  obd_standard text
);

-- 4. Sensors
create table if not exists public.sensors (
  sensor_id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems(problem_id) on delete cascade,
  sensor_name text not null,
  sensor_location text,
  failure_mode text,
  testing_method text
);

-- 5. Actuators
create table if not exists public.actuators (
  actuator_id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems(problem_id) on delete cascade,
  actuator_name text not null,
  actuator_type text,
  failure_symptoms text,
  testing_procedure text
);

-- 6. Parts & External Factors
create table if not exists public.parts_factors (
  part_id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems(problem_id) on delete cascade,
  component_name text not null,
  component_type text,
  failure_cause text,
  wear_indicator text,
  replacement_interval text
);

-- 7. Solutions
create table if not exists public.solutions (
  solution_id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems(problem_id) on delete cascade,
  solution_step text not null,
  step_order integer not null,
  estimated_time integer,
  difficulty_level text,
  special_notes text
);

-- 8. Tools Required (linked to solutions)
create table if not exists public.tools (
  tool_id uuid primary key default gen_random_uuid(),
  solution_id uuid not null references public.solutions(solution_id) on delete cascade,
  tool_name text not null,
  tool_category text,
  tool_specification text,
  is_mandatory boolean default true,
  alternative_tool text
);

-- 9. Labor Rate
create table if not exists public.labor_rates (
  labor_id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems(problem_id) on delete cascade,
  region text,
  skill_level text,
  labor_hours numeric(10,2),
  hourly_rate numeric(14,2),
  total_labor_cost numeric(14,2)
);

-- 10. Cost Estimation
create table if not exists public.cost_estimation (
  cost_id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems(problem_id) on delete cascade,
  part_cost_min numeric(14,2),
  part_cost_max numeric(14,2),
  labor_cost numeric(14,2),
  total_cost_estimate numeric(14,2),
  currency text,
  last_updated timestamptz default now()
);

-- 11. Theory & Explanation
create table if not exists public.technical_theory (
  theory_id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems(problem_id) on delete cascade,
  theory_title text not null,
  technical_explanation text,
  system_operation text,
  failure_mechanism text,
  preventive_measures text,
  reference_links text
);

-- 12. Vehicle Models (acts as link between problem and vehicle context)
create table if not exists public.vehicle_models (
  model_id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems(problem_id) on delete cascade,
  manufacturer text not null,
  model_name text not null,
  year_range text,
  engine_type text,
  transmission_type text,
  market_region text
);

-- 13. Safety Precautions
create table if not exists public.safety_precautions (
  safety_id uuid primary key default gen_random_uuid(),
  problem_id uuid not null references public.problems(problem_id) on delete cascade,
  precaution_type text,
  warning_level text,
  safety_description text not null,
  ppe_required text,
  hazard_type text,
  emergency_procedure text
);

-- 14. Problem Relations (self-referential graph)
create table if not exists public.problem_relations (
  relation_id uuid primary key default gen_random_uuid(),
  primary_problem_id uuid not null references public.problems(problem_id) on delete cascade,
  related_problem_id uuid not null references public.problems(problem_id) on delete cascade,
  relation_type text not null
);

-- Indexes for performance
create index if not exists idx_problems_system on public.problems(system_category);
create index if not exists idx_problems_code on public.problems(problem_code);
create index if not exists idx_dtc_codes_code on public.dtc_codes(dtc_code);
create index if not exists idx_vehicle_models_manufacturer on public.vehicle_models(manufacturer);

-- Full-text search index example for problems (name + description)
create index if not exists idx_problems_search
on public.problems
using gin (to_tsvector('english', coalesce(problem_name,'') || ' ' || coalesce(description,'')));
