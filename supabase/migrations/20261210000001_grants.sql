-- Newer Supabase projects don't automatically let the app read new tables.
-- Grant exactly what the app needs. Row level security still limits every
-- player to their own crew's rows.

grant usage on schema public to authenticated;

grant select on
  public.crews,
  public.profiles,
  public.missions,
  public.rewards,
  public.reward_redemptions,
  public.point_ledger,
  public.profile_stats
to authenticated;

grant update (display_name, avatar_url) on public.profiles to authenticated;

grant insert (crew_id, created_by, title, description, cost) on public.rewards to authenticated;
grant update (title, description, cost, is_active) on public.rewards to authenticated;
