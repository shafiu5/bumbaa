-- Live updates: adds the fuel-tracker tables to Supabase's realtime
-- publication so open pages refresh the moment a change is made from any
-- device. RLS still applies — each subscriber only receives changes to rows
-- they're allowed to read. Safe to re-run: tables already in the publication
-- (vessel-finance's 0017 adds vessels/fuel_entries/deliveries) are skipped.

do $$
declare
  t text;
begin
  foreach t in array array[
    'vessels',
    'locations',
    'deliveries',
    'fuel_entries',
    'adjustments'
  ] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
