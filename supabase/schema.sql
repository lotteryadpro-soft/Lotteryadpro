-- =====================================================================
-- LotteryAdPro — Supabase database setup  (v1.3.0)
-- কীভাবে চালাবেন: Supabase Dashboard → SQL Editor → New query → এই পুরো লেখা Paste → Run
-- (একাধিকবার চালালেও ক্ষতি নেই — আগের তথ্য মোছে না)
--
-- কী তৈরি হয়:
--   profiles       : প্রতিটি ব্যবহারকারীর কাউন্টারের তথ্য ও লোগো (শুধু নিজের সারি পড়া/লেখা যায়)
--   subscriptions  : ১৫ দিনের Trial ও টাকা-দেওয়া মেয়াদ (ব্যবহারকারী শুধু পড়তে পারে, বদলাতে পারে না)
--   payments       : আপনার নিজের হিসাবের খাতা (ব্যবহারকারী দেখতেই পারে না)
--   app_access()   : "এখন ঢুকতে পারবে কি না" — সার্ভারের ঘড়ি দিয়ে হিসাব (ব্রাউজারের তারিখ বদলে লাভ নেই)
--   Trigger        : নতুন কেউ Google দিয়ে প্রথমবার Login করলেই ১৫ দিনের Trial নিজে চালু
-- =====================================================================

-- ---------- ১) কাউন্টারের তথ্য ----------
create table if not exists public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  main       text not null check (char_length(main) between 2 and 28),
  sub        text not null default '' check (char_length(sub) <= 28),
  emblem     text not null check (emblem ~ '^[A-Z0-9]{2,4}$'),
  whatsapp   text not null check (whatsapp ~ '^[6-9][0-9]{9}$'),
  contact    text not null default '' check (contact = '' or contact ~ '^[0-9]{8,12}$'),
  address    text not null check (char_length(address) between 8 and 140),
  logo       text check (logo is null or (char_length(logo) <= 350000 and logo like 'data:image/png;base64,%')),
  updated_at timestamptz not null default now()
);

-- ---------- ২) Trial / Subscription ----------
create table if not exists public.subscriptions (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text,
  status     text not null default 'trial' check (status in ('trial', 'active', 'blocked')),
  trial_end  timestamptz not null,
  paid_until timestamptz,
  plan       text not null default 'monthly',
  note       text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- ৩) আপনার পেমেন্টের খাতা (Phase 3-এ Razorpay-র সাথেও কাজে লাগবে) ----------
create table if not exists public.payments (
  id         bigint generated always as identity primary key,
  user_id    uuid references auth.users (id) on delete set null,
  email      text,
  amount_inr numeric(10, 2) not null,
  months     int not null default 1,
  method     text not null default 'upi-manual',
  reference  text,
  paid_on    timestamptz not null default now(),
  note       text
);

-- ---------- ৪) নিরাপত্তা (Row Level Security) ----------
alter table public.profiles      enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments      enable row level security;

drop policy if exists profiles_select_own on public.profiles;
drop policy if exists profiles_insert_own on public.profiles;
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_select_own on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy profiles_insert_own on public.profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists subscriptions_select_own on public.subscriptions;
create policy subscriptions_select_own on public.subscriptions
  for select to authenticated using (user_id = (select auth.uid()));
-- subscriptions ও payments-এ আর কোনো policy নেই: ব্রাউজার থেকে লেখা/বদলানো সম্ভব নয়।

-- অতিরিক্ত দেয়াল: অধিকারই তুলে নেওয়া
revoke all on public.profiles      from anon;
revoke all on public.subscriptions from anon;
revoke all on public.payments      from anon, authenticated;
revoke insert, update, delete, truncate on public.subscriptions from authenticated;
revoke delete, truncate on public.profiles from authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.subscriptions to authenticated;

-- ---------- ৫) নতুন ব্যবহারকারীর জন্য ১৫ দিনের Trial ----------
-- Trial-এর দিন বদলাতে চাইলে নিচে এবং app_access() ফাংশনে '15 days' বদলান।
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.subscriptions (user_id, email, trial_end)
  values (new.id, new.email, now() + interval '15 days')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- এই Script চালানোর আগেই যারা Login করেছিল, তাদেরও একটি সারি দিন
insert into public.subscriptions (user_id, email, trial_end)
select u.id, u.email, now() + interval '15 days'
from auth.users u
where not exists (select 1 from public.subscriptions s where s.user_id = u.id);

-- ---------- ৬) "ঢুকতে পারবে কি?" — অ্যাপ এই ফাংশন ডাকে ----------
create or replace function public.app_access()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid      uuid := auth.uid();
  r        public.subscriptions;
  st       text;
  until_ts timestamptz;
  em       text;
begin
  if uid is null then
    return jsonb_build_object('status', 'anonymous');
  end if;

  select * into r from public.subscriptions where user_id = uid;
  if not found then
    select email into em from auth.users where id = uid;
    insert into public.subscriptions (user_id, email, trial_end)
    values (uid, em, now() + interval '15 days')
    on conflict (user_id) do nothing;
    select * into r from public.subscriptions where user_id = uid;
  end if;

  if r.status = 'blocked' then
    st := 'blocked';
    until_ts := null;
  elsif r.paid_until is not null and r.paid_until > now() then
    st := 'active';
    until_ts := r.paid_until;
  elsif r.trial_end > now() then
    st := 'trial';
    until_ts := r.trial_end;
  else
    st := 'expired';
    until_ts := coalesce(r.paid_until, r.trial_end);
  end if;

  return jsonb_build_object(
    'status',      st,
    'until',       until_ts,
    'days_left',   case when st in ('trial', 'active')
                        then greatest(0, ceil(extract(epoch from (until_ts - now())) / 86400))::int
                        else 0 end,
    'trial_end',   r.trial_end,
    'paid_until',  r.paid_until,
    'plan',        r.plan,
    'email',       r.email,
    'server_time', now()
  );
end;
$$;

revoke all on function public.app_access() from public, anon;
grant execute on function public.app_access() to authenticated;
