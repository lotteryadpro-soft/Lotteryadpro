-- =====================================================================
-- LotteryAdPro — আপনার (মালিকের) দৈনন্দিন কাজের SQL
-- Supabase Dashboard → SQL Editor-এ যেটা দরকার সেটুকু Paste করে Run করুন।
-- 'user@gmail.com' জায়গায় ব্যবহারকারীর Login-করা Gmail লিখুন।
-- =====================================================================

-- ১) সবার অবস্থা দেখা (নতুন আগে)
select s.email,
       case when s.status = 'blocked' then 'BLOCKED'
            when s.paid_until > now() then 'PAID'
            when s.trial_end > now() then 'TRIAL'
            else 'EXPIRED' end                       as state,
       s.trial_end::date                              as trial_ends,
       s.paid_until::date                             as paid_until,
       p.main || ' ' || p.sub                         as counter,
       p.whatsapp,
       s.created_at::date                             as joined
from public.subscriptions s
left join public.profiles p on p.user_id = s.user_id
order by s.created_at desc;

-- ২) ১ মাস (৩০ দিন) যোগ করা — টাকা পাওয়ার পরে। মেয়াদ বাকি থাকলে তার ওপর যোগ হয়।
update public.subscriptions
   set paid_until = greatest(coalesce(paid_until, now()), now()) + interval '30 days',
       status = 'active', updated_at = now()
 where email = 'user@gmail.com';

-- ৩) পেমেন্টের হিসাব খাতায় লিখে রাখা (ঐচ্ছিক, ২ নম্বরের সাথে চালান)
insert into public.payments (user_id, email, amount_inr, months, method, reference)
select user_id, email, 69, 1, 'upi-manual', 'UPI ref এখানে লিখুন'
from public.subscriptions where email = 'user@gmail.com';

-- ৪) Trial আরও কয়েকদিন বাড়ানো (যেমন ৭ দিন)
update public.subscriptions
   set trial_end = greatest(trial_end, now()) + interval '7 days', updated_at = now()
 where email = 'user@gmail.com';

-- ৫) কাউকে বন্ধ (Block) করা / আবার চালু করা
update public.subscriptions set status = 'blocked', updated_at = now() where email = 'user@gmail.com';
update public.subscriptions set status = 'active',  updated_at = now() where email = 'user@gmail.com';

-- ৬) আগামী ৫ দিনে যাদের মেয়াদ শেষ হবে (WhatsApp-এ মনে করিয়ে দেওয়ার জন্য)
select s.email, p.whatsapp, coalesce(s.paid_until, s.trial_end)::date as ends_on
from public.subscriptions s
left join public.profiles p on p.user_id = s.user_id
where s.status <> 'blocked'
  and coalesce(s.paid_until, s.trial_end) between now() and now() + interval '5 days'
order by ends_on;

-- ৭) এই মাসে মোট কত টাকা এসেছে
select coalesce(sum(amount_inr), 0) as total_inr, count(*) as payments
from public.payments
where paid_on >= date_trunc('month', now());

-- ৮) কারও সব তথ্য মুছে দেওয়া (ব্যবহারকারী চাইলে) — Dashboard → Authentication → Users থেকে Delete করলেও চলে
-- delete from auth.users where email = 'user@gmail.com';   -- profile ও subscription নিজে মুছে যাবে
