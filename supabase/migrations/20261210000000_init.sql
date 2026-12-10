-- Life Missions: initial schema
-- A "crew" is a group of players (today: a couple; later: maybe friends).
-- Points are never stored as a number on a profile. Every gain or spend is a
-- row in point_ledger, and balances are summed from it. This keeps a full
-- history and makes future features (seasons, stats, undo) easy.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.crews (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 60),
  invite_code text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 6)),
  max_members int  not null default 2 check (max_members >= 1),
  created_at  timestamptz not null default now()
);

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_url   text,
  crew_id      uuid references public.crews (id) on delete set null,
  created_at   timestamptz not null default now()
);
create index on public.profiles (crew_id);

create type public.mission_status as enum (
  'offered',    -- created, waiting for the assignee to accept
  'accepted',   -- assignee is working on it
  'declined',   -- assignee said no
  'submitted',  -- assignee says it's done, waiting for confirmation
  'completed',  -- confirmed, points awarded
  'failed',     -- deadline passed or confirmer marked it failed
  'cancelled'   -- giver withdrew it
);

create table public.missions (
  id           uuid primary key default gen_random_uuid(),
  crew_id      uuid not null references public.crews (id) on delete cascade,
  giver_id     uuid not null references public.profiles (id) on delete cascade,
  assignee_id  uuid not null references public.profiles (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 120),
  description  text check (char_length(description) <= 2000),
  points       int  not null check (points > 0 and points <= 100000),
  deadline     timestamptz,
  status       public.mission_status not null default 'offered',
  submit_note  text check (char_length(submit_note) <= 2000),
  review_note  text check (char_length(review_note) <= 2000),
  created_at   timestamptz not null default now(),
  accepted_at  timestamptz,
  submitted_at timestamptz,
  resolved_at  timestamptz
);
create index on public.missions (crew_id, status);
create index on public.missions (assignee_id, status);

create table public.rewards (
  id          uuid primary key default gen_random_uuid(),
  crew_id     uuid not null references public.crews (id) on delete cascade,
  created_by  uuid not null references public.profiles (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 2000),
  cost        int  not null check (cost > 0 and cost <= 1000000),
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index on public.rewards (crew_id, is_active);

create type public.redemption_status as enum ('requested', 'fulfilled', 'cancelled');

create table public.reward_redemptions (
  id          uuid primary key default gen_random_uuid(),
  crew_id     uuid not null references public.crews (id) on delete cascade,
  reward_id   uuid not null references public.rewards (id) on delete cascade,
  redeemed_by uuid not null references public.profiles (id) on delete cascade,
  cost        int  not null check (cost > 0), -- price at time of purchase
  status      public.redemption_status not null default 'requested',
  created_at  timestamptz not null default now(),
  resolved_at timestamptz
);
create index on public.reward_redemptions (crew_id, status);

create table public.point_ledger (
  id            uuid primary key default gen_random_uuid(),
  crew_id       uuid not null references public.crews (id) on delete cascade,
  profile_id    uuid not null references public.profiles (id) on delete cascade,
  delta         int  not null check (delta <> 0),
  reason        text not null check (reason in ('mission_completed', 'reward_redeemed', 'reward_refunded', 'adjustment')),
  mission_id    uuid references public.missions (id) on delete set null,
  redemption_id uuid references public.reward_redemptions (id) on delete set null,
  created_at    timestamptz not null default now()
);
create index on public.point_ledger (profile_id);
-- A mission can only pay out once.
create unique index point_ledger_one_payout_per_mission
  on public.point_ledger (mission_id) where reason = 'mission_completed';

-- Lifetime points earned (for ranks) and current spendable balance.
create view public.profile_stats with (security_invoker = true) as
select
  p.id as profile_id,
  p.crew_id,
  coalesce(sum(l.delta), 0)::int as balance,
  coalesce(sum(l.delta) filter (where l.reason = 'mission_completed'), 0)::int as lifetime_earned,
  count(l.id) filter (where l.reason = 'mission_completed')::int as missions_completed
from public.profiles p
left join public.point_ledger l on l.profile_id = p.id
group by p.id, p.crew_id;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function public.my_crew_id()
returns uuid language sql stable security definer set search_path = public as $$
  select crew_id from public.profiles where id = auth.uid();
$$;

-- Who confirms a mission: the giver, or for a self-mission, a crewmate.
create or replace function public.can_confirm(m public.missions)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when m.giver_id <> m.assignee_id then auth.uid() = m.giver_id
    else auth.uid() <> m.assignee_id
         and exists (select 1 from public.profiles where id = auth.uid() and crew_id = m.crew_id)
  end;
$$;

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row level security: you only ever see your own crew's data.
-- All changes to missions, points and redemptions go through the functions
-- below, so the rules (who can confirm, no double payouts, can't overspend)
-- can't be bypassed from the app.
-- ---------------------------------------------------------------------------

alter table public.crews              enable row level security;
alter table public.profiles           enable row level security;
alter table public.missions           enable row level security;
alter table public.rewards            enable row level security;
alter table public.reward_redemptions enable row level security;
alter table public.point_ledger       enable row level security;

create policy "crew: members read" on public.crews
  for select using (id = public.my_crew_id());

create policy "profiles: read self and crew" on public.profiles
  for select using (id = auth.uid() or (crew_id is not null and crew_id = public.my_crew_id()));
create policy "profiles: update self" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
-- crew_id may only change through create_crew / join_crew / leave_crew.
revoke update on public.profiles from authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

create policy "missions: crew read" on public.missions
  for select using (crew_id = public.my_crew_id());

create policy "rewards: crew read" on public.rewards
  for select using (crew_id = public.my_crew_id());
create policy "rewards: crew create" on public.rewards
  for insert with check (crew_id = public.my_crew_id() and created_by = auth.uid());
create policy "rewards: creator edits" on public.rewards
  for update using (created_by = auth.uid()) with check (created_by = auth.uid() and crew_id = public.my_crew_id());

create policy "redemptions: crew read" on public.reward_redemptions
  for select using (crew_id = public.my_crew_id());

create policy "ledger: crew read" on public.point_ledger
  for select using (crew_id = public.my_crew_id());

-- ---------------------------------------------------------------------------
-- Crew functions
-- ---------------------------------------------------------------------------

create or replace function public.create_crew(crew_name text)
returns public.crews language plpgsql security definer set search_path = public as $$
declare c public.crews;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if public.my_crew_id() is not null then raise exception 'You are already in a crew'; end if;
  insert into public.crews (name) values (crew_name) returning * into c;
  update public.profiles set crew_id = c.id where id = auth.uid();
  return c;
end;
$$;

create or replace function public.join_crew(code text)
returns public.crews language plpgsql security definer set search_path = public as $$
declare c public.crews; members int;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if public.my_crew_id() is not null then raise exception 'You are already in a crew'; end if;
  select * into c from public.crews where invite_code = upper(trim(code)) for update;
  if not found then raise exception 'No crew with that code'; end if;
  select count(*) into members from public.profiles where crew_id = c.id;
  if members >= c.max_members then raise exception 'That crew is full'; end if;
  update public.profiles set crew_id = c.id where id = auth.uid();
  return c;
end;
$$;

-- ---------------------------------------------------------------------------
-- Mission functions (the mission loop)
-- ---------------------------------------------------------------------------

create or replace function public.create_mission(
  p_assignee_id uuid, p_title text, p_description text, p_points int, p_deadline timestamptz default null
) returns public.missions language plpgsql security definer set search_path = public as $$
declare m public.missions; crew uuid := public.my_crew_id();
begin
  if crew is null then raise exception 'Join a crew first'; end if;
  if not exists (select 1 from public.profiles where id = p_assignee_id and crew_id = crew) then
    raise exception 'Assignee is not in your crew';
  end if;
  insert into public.missions (crew_id, giver_id, assignee_id, title, description, points, deadline, status, accepted_at)
  values (
    crew, auth.uid(), p_assignee_id, p_title, p_description, p_points, p_deadline,
    -- A mission you give yourself is accepted straight away.
    case when p_assignee_id = auth.uid() then 'accepted'::public.mission_status else 'offered' end,
    case when p_assignee_id = auth.uid() then now() end
  ) returning * into m;
  return m;
end;
$$;

create or replace function public.respond_to_mission(p_mission_id uuid, p_accept boolean)
returns public.missions language plpgsql security definer set search_path = public as $$
declare m public.missions;
begin
  select * into m from public.missions where id = p_mission_id for update;
  if not found or m.assignee_id <> auth.uid() then raise exception 'Not your mission'; end if;
  if m.status <> 'offered' then raise exception 'Mission is not waiting for an answer'; end if;
  update public.missions
     set status = case when p_accept then 'accepted'::public.mission_status else 'declined' end,
         accepted_at = case when p_accept then now() end,
         resolved_at = case when p_accept then null else now() end
   where id = m.id returning * into m;
  return m;
end;
$$;

create or replace function public.submit_mission(p_mission_id uuid, p_note text default null)
returns public.missions language plpgsql security definer set search_path = public as $$
declare m public.missions;
begin
  select * into m from public.missions where id = p_mission_id for update;
  if not found or m.assignee_id <> auth.uid() then raise exception 'Not your mission'; end if;
  if m.status <> 'accepted' then raise exception 'Mission is not in progress'; end if;
  update public.missions set status = 'submitted', submit_note = p_note, submitted_at = now()
   where id = m.id returning * into m;
  return m;
end;
$$;

-- Confirmer approves (points paid), sends it back (still in progress), or fails it.
create or replace function public.review_mission(p_mission_id uuid, p_decision text, p_note text default null)
returns public.missions language plpgsql security definer set search_path = public as $$
declare m public.missions;
begin
  select * into m from public.missions where id = p_mission_id for update;
  if not found or not public.can_confirm(m) then raise exception 'You cannot confirm this mission'; end if;
  if m.status <> 'submitted' then raise exception 'Mission has not been submitted'; end if;

  if p_decision = 'approve' then
    update public.missions set status = 'completed', review_note = p_note, resolved_at = now()
     where id = m.id returning * into m;
    insert into public.point_ledger (crew_id, profile_id, delta, reason, mission_id)
    values (m.crew_id, m.assignee_id, m.points, 'mission_completed', m.id);
  elsif p_decision = 'reject' then
    update public.missions set status = 'accepted', review_note = p_note, submitted_at = null
     where id = m.id returning * into m;
  elsif p_decision = 'fail' then
    update public.missions set status = 'failed', review_note = p_note, resolved_at = now()
     where id = m.id returning * into m;
  else
    raise exception 'Decision must be approve, reject or fail';
  end if;
  return m;
end;
$$;

create or replace function public.cancel_mission(p_mission_id uuid)
returns public.missions language plpgsql security definer set search_path = public as $$
declare m public.missions;
begin
  select * into m from public.missions where id = p_mission_id for update;
  if not found or m.giver_id <> auth.uid() then raise exception 'Only the giver can cancel'; end if;
  if m.status not in ('offered', 'accepted') then raise exception 'Mission can no longer be cancelled'; end if;
  update public.missions set status = 'cancelled', resolved_at = now() where id = m.id returning * into m;
  return m;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reward functions
-- ---------------------------------------------------------------------------

create or replace function public.redeem_reward(p_reward_id uuid)
returns public.reward_redemptions language plpgsql security definer set search_path = public as $$
declare r public.rewards; red public.reward_redemptions; bal int;
begin
  select * into r from public.rewards where id = p_reward_id and is_active;
  if not found or r.crew_id <> public.my_crew_id() then raise exception 'Reward not available'; end if;
  if r.created_by = auth.uid() then raise exception 'You cannot buy your own reward'; end if;
  -- Lock this player's ledger rows so two taps can't overspend.
  perform 1 from public.profiles where id = auth.uid() for update;
  select coalesce(sum(delta), 0) into bal from public.point_ledger where profile_id = auth.uid();
  if bal < r.cost then raise exception 'Not enough points (you have %, need %)', bal, r.cost; end if;
  insert into public.reward_redemptions (crew_id, reward_id, redeemed_by, cost)
  values (r.crew_id, r.id, auth.uid(), r.cost) returning * into red;
  insert into public.point_ledger (crew_id, profile_id, delta, reason, redemption_id)
  values (r.crew_id, auth.uid(), -r.cost, 'reward_redeemed', red.id);
  return red;
end;
$$;

-- The reward's creator marks it delivered, or cancels it (points refunded).
create or replace function public.resolve_redemption(p_redemption_id uuid, p_fulfilled boolean)
returns public.reward_redemptions language plpgsql security definer set search_path = public as $$
declare red public.reward_redemptions; creator uuid;
begin
  select * into red from public.reward_redemptions where id = p_redemption_id for update;
  if not found then raise exception 'Not found'; end if;
  select created_by into creator from public.rewards where id = red.reward_id;
  if creator <> auth.uid() then raise exception 'Only the reward creator can resolve this'; end if;
  if red.status <> 'requested' then raise exception 'Already resolved'; end if;
  update public.reward_redemptions
     set status = case when p_fulfilled then 'fulfilled'::public.redemption_status else 'cancelled' end,
         resolved_at = now()
   where id = red.id returning * into red;
  if not p_fulfilled then
    insert into public.point_ledger (crew_id, profile_id, delta, reason, redemption_id)
    values (red.crew_id, red.redeemed_by, red.cost, 'reward_refunded', red.id);
  end if;
  return red;
end;
$$;

-- ---------------------------------------------------------------------------
-- Permissions and realtime
-- ---------------------------------------------------------------------------

revoke all on function public.can_confirm(public.missions) from public, anon;
revoke all on function public.handle_new_user() from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array[
    'create_crew(text)', 'join_crew(text)',
    'create_mission(uuid,text,text,int,timestamptz)', 'respond_to_mission(uuid,boolean)',
    'submit_mission(uuid,text)', 'review_mission(uuid,text,text)', 'cancel_mission(uuid)',
    'redeem_reward(uuid)', 'resolve_redemption(uuid,boolean)', 'my_crew_id()'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

grant select on public.profile_stats to authenticated;

alter publication supabase_realtime add table public.missions, public.point_ledger, public.reward_redemptions, public.profiles;
