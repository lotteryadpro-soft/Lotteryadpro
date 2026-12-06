# LotteryAdPro — Google Login ও ১৫ দিনের Trial চালু করার গাইড (v1.3.0)

> এই গাইড একবারই করতে হবে। সময় লাগবে প্রায় ৩০–৪০ মিনিট। কোনো টাকা লাগবে না।
> আটকে গেলে যে ধাপে আছেন তার Screenshot আমাকে পাঠান — আমি দেখে বলে দেব।

## আগে জেনে রাখুন

- **এই ZIP-এর ফাইল GitHub-এ Upload করলেই আপনার চালু অ্যাপ নষ্ট হবে না।** `js/config.js`-এ Supabase-এর ঘর দুটি ফাঁকা থাকলে অ্যাপ আগের মতোই শুধু Activation Key দিয়ে চলে।
- Login চালু হয় তখনই, যখন আপনি নিচের **ধাপ ৫-এ** ওই দুটি ঘর পূরণ করেন।
- যাঁরা আগে থেকে Activation Key দিয়ে Activate করা, তাঁরা Login ছাড়াই আগের মতো চলবে (Good Luck-সহ)।
- নতুন ব্যবহারকারী Google দিয়ে Login করলে ১৫ দিন Free; ১৫ দিন পর "Subscribe" পর্দা আসে (WhatsApp 79089 84063-এ যোগাযোগ)।
- **Secret / service_role key কখনো `config.js` বা GitHub-এ বসাবেন না।** শুধু **Publishable key** (`sb_publishable_...`) বসবে — এটি ব্রাউজারে থাকাই নিরাপদ।

---

## ধাপ ১ — Supabase-এ Project বানান

1. https://supabase.com → **Start your project** → GitHub বা Google দিয়ে Sign up।
2. **New project** চাপুন।
   - **Name:** `lotteryadpro`
   - **Database Password:** একটি শক্ত পাসওয়ার্ড দিন এবং **নিজের কাছে লিখে রাখুন** (আমাকে পাঠাবেন না)।
   - **Region:** `South Asia (Mumbai)` — ভারতের সবচেয়ে কাছে, তাই দ্রুত।
   - Plan: **Free**।
3. ১–২ মিনিট অপেক্ষা করুন, Project তৈরি হবে।
4. বাঁ মেনুতে **Project Settings (⚙) → API Keys** খুলুন। এখান থেকে দুটি জিনিস লাগবে (ধাপ ৫-এ):
   - **Project URL** — দেখতে `https://xxxxxxxx.supabase.co`
   - **Publishable key** — দেখতে `sb_publishable_...`
   (না পেলে Project-এর ওপরে **Connect** বোতামেও এই দুটি থাকে।)

## ধাপ ২ — ডাটাবেস সাজান (একটি Script চালান)

1. বাঁ মেনু **SQL Editor → New query**।
2. এই ZIP-এর `supabase/schema.sql` ফাইলটি Notepad-এ খুলে পুরো লেখা Copy করে এখানে Paste করুন।
3. নিচে ডানদিকে **Run** চাপুন। "Success. No rows returned" এলে ঠিক আছে।
   (ভুলে দুবার চালালেও ক্ষতি নেই।)

এতে তৈরি হলো: কাউন্টারের তথ্য রাখার ঘর, Trial/Subscription-এর ঘর, আর "ঢোকার অনুমতি আছে কি?" যাচাইয়ের নিয়ম। অন্য কেউ আপনার ব্যবহারকারীর তথ্য দেখতে বা নিজের Trial বাড়াতে পারবে না।

## ধাপ ৩ — Google-এর সাথে যুক্ত করুন (Google Cloud Console)

Google Login-এর জন্য Google-এর কাছ থেকে একটি "Client ID" ও "Client Secret" নিতে হয়। এটাও বিনামূল্যে।

1. https://console.cloud.google.com → আপনার Gmail দিয়ে Login।
2. ওপরের Project বাছাই-বাক্সে **New Project** → নাম `LotteryAdPro` → **Create** → তৈরি হলে সেই Project বাছুন।
3. মেনু (☰) → **APIs & Services → OAuth consent screen** (অথবা সার্চে **Google Auth Platform** লিখুন) → **Get started**।
   - **App name:** `LotteryAdPro`
   - **User support email:** আপনার Gmail
   - **Audience:** **External**
   - **Contact email:** আপনার Gmail → শর্ত মেনে **Create**।
4. বাঁ মেনুতে **Branding** এ App name ঠিক আছে কি দেখুন। **Data Access (Scopes)** এ কিছু বাড়াবেন না — `email`, `profile`, `openid` যথেষ্ট। (বাড়তি Scope দিলে Google-এর যাচাইয়ে অনেক দিন লাগে।)
5. বাঁ মেনু **Clients → Create client**:
   - **Application type:** **Web application**
   - **Name:** `LotteryAdPro Web`
   - **Authorized JavaScript origins → Add URI:** আপনার সাইটের ঠিকানা, **শেষে কোনো `/repo-নাম` ছাড়া**।
     যেমন সাইট যদি `https://yourname.github.io/lotteryadpro/` হয়, তাহলে লিখুন `https://yourname.github.io`
   - **Authorized redirect URIs → Add URI:** `https://xxxxxxxx.supabase.co/auth/v1/callback`
     (`xxxxxxxx` = ধাপ ১-এর Project URL-এর নাম। Supabase-এর **Authentication → Providers → Google** পাতায় এই ঠিকানা লেখা থাকে, সেখান থেকে Copy করাই সবচেয়ে নিরাপদ।)
   - **Create** চাপুন।
6. যে বাক্স আসবে সেখান থেকে **Client ID** ও **Client Secret** Copy করে রাখুন (Secret অন্য কাউকে দেবেন না)।
7. **খুব জরুরি:** বাঁ মেনু **Audience → Publish app** (Testing থেকে **In production**)। না করলে শুধু আপনার দেওয়া ১০০ জন "Test user" ঢুকতে পারবে এবং ৭ দিন পরপর Login ভেঙে যাবে। শুধু email/profile Scope হলে Google-এর আলাদা যাচাই লাগে না।

## ধাপ ৪ — Supabase-কে Google-এর তথ্য দিন

1. Supabase → **Authentication → Providers (Sign In / Providers) → Google**।
2. **Enable** চালু করুন। ধাপ ৩-এর **Client ID** ও **Client Secret** Paste করে **Save**।
3. Supabase → **Authentication → URL Configuration**:
   - **Site URL:** আপনার সাইটের পুরো ঠিকানা, যেমন `https://yourname.github.io/lotteryadpro/`
   - **Redirect URLs → Add URL:** একই ঠিকানা এবং সাথে `https://yourname.github.io/lotteryadpro/**` (দুটোই দিন)
   - **Save**।

## ধাপ ৫ — অ্যাপে দুটি মান বসান

GitHub-এ আপনার Repository খুলে `js/config.js` ফাইলে যান → ✏ (Edit) চাপুন। এই অংশটি খুঁজুন:

```
supabaseUrl: "",
supabasePublishableKey: "",
```

ফাঁকা `""`-এর ভেতরে ধাপ ১-এর দুটি মান বসান:

```
supabaseUrl: "https://xxxxxxxx.supabase.co",
supabasePublishableKey: "sb_publishable_xxxxxxxxxxxx",
```

**Commit changes** চাপুন। ১–২ মিনিট পর `Ctrl + F5` দিয়ে সাইট খুলুন — এবার "Continue with Google" পর্দা আসবে।

> ফাইল Edit করতে ভয় লাগলে মান দুটি আমাকে পাঠান (Publishable key পাঠানো নিরাপদ) — আমি `config.js` বানিয়ে দেব।

## ধাপ ৬ — নিজে পরীক্ষা করুন

1. আলাদা Chrome Profile বা Incognito Window-তে সাইট খুলুন → **Continue with Google** → আপনার (বা বন্ধুর) Gmail দিয়ে Login।
2. কাউন্টারের তথ্য ও লোগো দিয়ে **Save** করুন। ডান বাক্সে "☁ সার্ভারে সংরক্ষিত" দেখাবে। চিপে **Free trial · 15 days left** দেখাবে।
3. **Sign out** করে আবার Login করুন — তথ্য ফিরে এলে সব ঠিক।
4. Supabase → **Table Editor → subscriptions**-এ ওই email-এর সারি দেখতে পাবেন।

কোনো ধাপে সমস্যা হলে:

| সমস্যা | কারণ ও সমাধান |
|---|---|
| Google পাতায় `redirect_uri_mismatch` | ধাপ ৩-এর **Authorized redirect URIs**-এর ঠিকানা Supabase-এর Google পাতার Callback URL-এর সাথে হুবহু মেলেনি। Copy-Paste করুন। |
| Login-এর পর আবার Login পর্দা | ধাপ ৪-এর **Site URL / Redirect URLs** ঠিক নেই (শেষের `/` ও `**` লক্ষ্য করুন)। |
| "Access blocked: app not verified" | ধাপ ৩-এর ৭ নম্বর (**Publish app**) করা হয়নি। |
| Login হয় কিন্তু "সার্ভার থেকে উত্তর আসেনি" | ধাপ ২-এর SQL Script চালানো হয়নি, অথবা ধাপ ৫-এর মান ভুল। |
| লোগো/তথ্য সার্ভারে Save হয় না | SQL Script আবার চালান; Table Editor-এ `profiles` টেবিল আছে কি দেখুন। |

---

## আপনার দৈনন্দিন কাজ (মালিক হিসেবে)

কেউ ₹69 পাঠিয়ে WhatsApp-এ জানালে:

1. Supabase → **SQL Editor** → `supabase/admin_queries.sql` থেকে **"২) ১ মাস যোগ করা"** অংশটি Paste করুন, `user@gmail.com`-এর জায়গায় তাঁর Login করা Gmail লিখে **Run**।
2. ব্যবহারকারী Subscribe পর্দায় **"পেমেন্ট করেছি — আবার যাচাই করুন"** চাপলেই অ্যাপ খুলে যাবে।
3. হিসাব রাখতে চাইলে ফাইলের **"৩)"** অংশটিও চালান।

ওই ফাইলে আরও আছে: সবার অবস্থা দেখা, Trial বাড়ানো, কাউকে Block করা, কার মেয়াদ শিগগিরই শেষ, এই মাসে কত টাকা এল।

## মনে রাখার কয়েকটি কথা (সৎ সীমাবদ্ধতা)

- **Free Supabase Project ১ সপ্তাহ কোনো কাজ না হলে "Pause" হয়ে যায়** (Login বন্ধ)। ব্যবহারকারীরা রোজ ঢুকলে সমস্যা নেই। নিরাপদ থাকতে ZIP-এর `supabase/keepalive.yml` ফাইলটি ঐচ্ছিকভাবে GitHub-এ বসাতে পারেন (ভেতরের নির্দেশ দেখুন)। Pause হলে Supabase Dashboard থেকে **Restore** চাপলেই আবার চালু হয়। আয় শুরু হলে Pro Plan ($25/মাস) নেওয়া ভালো — তাতে Backup-ও থাকে।
- Free Plan-এ **Backup নেই**। মাসে একবার Table Editor থেকে `profiles` ও `subscriptions` **Export CSV** করে রাখুন।
- মেয়াদের হিসাব সার্ভারের ঘড়িতে হয়, তাই কম্পিউটারের তারিখ বদলে লাভ নেই। তবে অ্যাপটি ব্রাউজারে চলে — খুব দক্ষ কেউ কোড ঘেঁটে "পর্দা" এড়াতে পারে। এই বাজারে (পশ্চিমবঙ্গের লটারী কাউন্টার) এটি গ্রহণযোগ্য ঝুঁকি। পরে (ধাপ ৩ — Razorpay) পেমেন্ট অটোমেটিক হবে।
- এক Google Account = এক Trial। কেউ নতুন Gmail বানিয়ে আবার Trial নিতে পারে; পরে প্রয়োজন হলে আমরা ফোন-নম্বর বা ডিভাইস সীমা যোগ করব।
- ব্যবহারকারীর Google email, কাউন্টারের নাম/ফোন/ঠিকানা/লোগো আপনার Supabase-এ থাকে। পরে ব্যবহারের শর্ত (Terms) ও গোপনীয়তা নীতি (Privacy) পাতা যোগ করা হবে (পেমেন্ট চালুর আগে জরুরি)।
