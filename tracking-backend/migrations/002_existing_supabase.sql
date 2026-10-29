-- Additive patch for the existing Supabase schema. Does not modify existing rows.
ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS profile_image_public_id text,
    ADD COLUMN IF NOT EXISTS reset_token varchar(64),
    ADD COLUMN IF NOT EXISTS reset_expires bigint,
    ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
CREATE UNIQUE INDEX IF NOT EXISTS users_reset_token_idx ON public.users(reset_token);
CREATE INDEX IF NOT EXISTS vehicles_user_idx ON public.vehicles(user_id);
CREATE INDEX IF NOT EXISTS gps_logs_vehicle_time_idx ON public.gps_logs(vehicle_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS alerts_user_time_idx ON public.alerts(user_id, created_at DESC);
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gps_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
-- App sessions are Express JWT sessions; public Supabase API roles must not
-- access password hashes or tracker data directly.
REVOKE ALL ON public.users, public.vehicles, public.vehicle_status, public.gps_logs,
    public.alerts, public.user_settings FROM anon, authenticated;
