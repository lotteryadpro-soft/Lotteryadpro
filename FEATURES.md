# FEATURES.md — বাস্তবায়িত Feature-এর তালিকা (v1.3.0)

ভবিষ্যতে কোড বদলানোর সময় এই তালিকা মিলিয়ে দেখুন, যাতে আগের কোনো Feature হারিয়ে না যায়।
(Claude-কে নতুন কাজ দেওয়ার সময় এই ফাইল ও সব `js/` ফাইল একসঙ্গে দিন।)

## Platform
- [x] ব্রাউজারে চলে (Chrome, Windows 10/11), কিছু Install লাগে না
- [x] HTML + CSS + Vanilla JavaScript; কোনো Framework নেই
- [x] সব PDF/ছবির কাজ ব্রাউজারের ভেতরে; কিছু Server-এ যায় না
- [x] `lib/`-এ লাইব্রেরি রাখা (pdf-lib 1.17.1, PDF.js 3.11.174) → প্রথমবার লোডের পর Internet ছাড়াও PDF বানানো যায়
- [x] ফন্ট প্রজেক্টের ভেতরে (Noto Sans Bengali, Barlow Condensed — OFL লাইসেন্স)
- [x] GitHub Pages-এ বা ডাবল-ক্লিকে (file://) — দুইভাবেই চলে

## Activation (`js/activation.js`)
- [x] Activation Screen; Secret Key দিলে Browser চালু
- [x] Key কোডে নেই — শুধু SHA-256 ছাপ (`config.js`)
- [x] Device ID (এলোমেলো, LocalStorage); প্রতিবার Key চায় না
- [x] ৫ বার ভুল হলে ৩০ সেকেন্ড আটকে রাখে
- [x] "Deactivate This Browser" বোতাম; Status দেখায়
- [x] `tools/key-generator.html` দিয়ে নতুন Key বানানো যায়

## ধাপ ১ — PDF Upload (`js/pdf-engine.js`, `js/app.js`)
- [x] শুধু PDF; নাম, সাইজ, পৃষ্ঠা সংখ্যা, মাপ (mm) দেখায়
- [x] নকল/নষ্ট/Password-দেওয়া PDF-এর জন্য স্পষ্ট ত্রুটি বার্তা
- [x] বহু-পৃষ্ঠা PDF: কোন পৃষ্ঠা বদলাবে বাছা যায়
- [x] Original ফাইল কখনো বদলায় না

## ধাপ ২ — Mode
- [x] Normal (Full Ad) / Special Prize (Half Ad + Winner Panel)
- [x] Mode বদলালেই Prompt, Upload বাক্স ও Prize অংশ বদলায়; ধাপের নম্বর আপনা-আপনি ঠিক হয়

## ধাপ ৩ — Gemini / ChatGPT Prompt (`js/prompts.js`)
- [x] (v1.1) Tool বাছাই: Gemini (ডিফল্ট) / ChatGPT; পছন্দ LocalStorage-এ মনে থাকে; বোতামের নাম ও খোলা ঠিকানা সেই অনুযায়ী
- [x] (v1.1) Gemini Prompt-এ আগে বসানো নির্দেশ: Image বানাও, aspect ratio 21:9 (Full) / 4:3 (Half), কিনারা পর্যন্ত ভরাট, নিরাপদ মার্জিন, Watermark/মকআপ নয়; "সামান্য টানা হবে" জানানো
- [x] (v1.1) Gemini ✦ Watermark Off করার টিপ দেখানো
- [x] দুটি সম্পূর্ণ Prompt (Full ২৩৩৯×৮৭২, Half ১১৬৯×৮৭২); GLC Gold Emblem ChatGPT নিজে বানায়
- [x] (v1.2) কাউন্টারের তথ্য `config.js` থেকে নয়, ব্যবহারকারীর Account details (`js/profile.js`) থেকে; বদলালে দুই Prompt-ই (Gemini ও ChatGPT) নিজে বদলায়; তথ্য না থাকলে Prompt তৈরি হয় না
- [x] Copy Selected Prompt; Copy Prompt & Open ChatGPT (Popup-ব্লক এড়ায়)
- [x] Copy ব্যর্থ হলে সম্পূর্ণ Prompt Select + "Ctrl + C চাপুন" নির্দেশ
- [x] Prompt কখনো খালি দেখায় না

## ধাপ ৪ — Ad ছবি (`js/ads.js`)
- [x] (v1.1) যেকোনো অনুপাতের ছবি এলাকা পুরো ভরাট করে টেনে (stretch) বসে; টানা ১৫%-এর বেশি হলে সতর্কতা (আটকায় না)
- [x] (v1.1) "অনুপাত ঠিক রাখুন" টিক: টানা বন্ধ, অনুপাত ঠিক রেখে মাঝখানে বসে
- [x] কম Resolution ও PNG-ছাড়া ফরম্যাটের সতর্কতা; ছবি নয় এমন ফাইল বাতিল

## ধাপ ৫ — Special Prize (`js/prizes.js`)
- [x] ১/২/৩ Prize; সংখ্যা বদলালে আগে লেখা তথ্য থাকে
- [x] Prize Name (MORNING/DAY/EVENING বোতাম বা নিজে লেখা), Ticket No., Ticket Sem (5,10,30,50,100,200; ডিফল্ট 10), Prize Amount per Sem
- [x] Total = Base × Sem, সঙ্গে সঙ্গে হিসাব; Indian format (₹1,00,000.00)
- [x] যাচাই: নাম/টিকিট খালি নয়, টাকা শূন্যের বেশি ও সঠিক সংখ্যা; ভুল থাকলে PDF তৈরি হয় না

## Winner Panel (`js/panel.js`)
- [x] বাংলা শিরোনাম "আজকে আমাদের / Counter এ উঠল"
- [x] ১ Prize: বড় Hero ডিজাইন; ২ Prize: দুটি বড় Card; ৩ Prize: তিনটি Compact Card
- [x] প্রতি Card-এ Prize Name, Total Winning Amount, Ticket No., Sem
- [x] লেখা যতটা সম্ভব বড়; জায়গা কম হলে নিজে ছোট হয়; লেখা কখনো ওপর-নিচ চাপে না

## ধাপ ৬ — Replacement Area
- [x] (v1.1) **Auto-detect** (`js/detect.js`): PDF Upload/পৃষ্ঠা বদলালে পৃষ্ঠার ছবি দেখে নীল বার (নিচ), ফাঁকা হালকা সারির ব্যান্ড + তার নিচের বর্ডার-লাইন (ওপর), দুই পাশের Frame (বাঁ-ডান) মেপে Area বসায়; নিশ্চিত না হলে সংরক্ষিত/ডিফল্ট মান ও স্পষ্ট বার্তা
- [x] (v1.1) Auto-detect টিক-বাক্স, "Re-detect from PDF" বোতাম; হাতে মান বদলানোও চলে
- [x] Left/Top/Width/Height (%) — আপনার PDF মেপে ডিফল্ট বসানো (পুরোনো Ad + CROREPATIS পটি)
- [x] 5th Prize-এর নীল লাইন ও লাল Frame অক্ষত
- [x] PDF-এর ছবির ওপর লাল ড্যাশ-বক্সে জায়গা দেখা যায়; Preview ছবি ওই বক্সে বসে দেখা যায়
- [x] Save / Reset; Browser বন্ধ করলেও সেটিং থাকে

## ধাপ ৭ — Preview & Download
- [x] Advertisement Preview (২৩৩৯×৮৭২)
- [x] PDF তৈরির Progress; তৈরি PDF আবার খুলে যাচাই; তারপরই "সম্পন্ন" বার্তা
- [x] Original বনাম Updated পাশাপাশি Preview
- [x] আউটপুট নাম: `OriginalName_UPDATED.pdf`; "Download again" লিংক
- [x] (v1.1) তৈরি ছবি Area-র মাপে পুরো টেনে বসে + বাঁ/ডান/ওপরে ০.০৬ pt বাড়তি (পুরোনো Ad-এর কিনারা ঢাকতে); নিচে নয়, নীল বার অক্ষত
- [x] "অনুপাত ঠিক রাখুন" টিক দিলে PDF-এও টানা হয় না

## পরীক্ষিত (Headless Chrome, ৪০+ স্বয়ংক্রিয় Test)
(v1.1) নিজে-মাপা: নমুনা PDF ও কৃত্রিমভাবে সরানো/স্কেল-করা ৪টি PDF-এ ≤০.২৫ pt ভুল; বাইরে অপরিবর্তিত, নীল বার অক্ষত, Frame প্রায় অক্ষত।
Activation, Mode, দুই Prompt, Copy (ও ব্যর্থ-Copy fallback), ১/২/৩ Prize, হিসাব, Ad যাচাই, PDF Upload, Area, Preview,
PDF তৈরি (এলাকার বাইরে এক পিক্সেলও বদলায়নি; 5th Prize লাইন হুবহু একই), Original অপরিবর্তিত, বহু-পৃষ্ঠা, Refresh-এ Activation, Deactivate।


## v1.2.0 — LotteryAdPro ও Account details
- [x] নতুন নাম ও চেহারা: LotteryAdPro, গাঢ় নীল + সোনালি হেডার, মুকুট-চিহ্ন, ট্যাগলাইন "Your Counter. Your Brand. Your Advertisement.", নতুন Favicon, পেজের নিচে সংস্করণ নম্বর
- [x] ডানদিকে **Account details** বাক্স (ছোট পর্দায় ওপরে): Emblem-ব্যাজ, কাউন্টারের নাম (মূল + নিচের লাইন), WhatsApp, Contact, ঠিকানা, Plan-এর অবস্থা ("Free beta access"), ✎ Edit
- [x] প্রথমবার Welcome/Setup: তথ্য সংরক্ষণের আগে কাজের ধাপগুলো লুকানো থাকে
- [x] যাচাই: নাম ২–২৮ অক্ষর, Emblem ২–৪ অক্ষর (অটো-প্রস্তাব), WhatsApp ১০ অঙ্ক (+91/০ থাকলে বাদ), Contact ঐচ্ছিক ও WhatsApp-এর সমান নয়, ঠিকানা ৮–১৪০ অক্ষর; ইনপুট থেকে HTML চালানো হয় না
- [x] Prompt (Full/Half, Gemini/ChatGPT) সম্পূর্ণ প্রোফাইল-ভিত্তিক: নাম, Emblem-এর অক্ষর, ফোন, ঠিকানা, Filename; Contact/নিচের লাইন না থাকলে সেই অংশ বাদ
- [x] Ad-এর Filename-এর ইঙ্গিত (ধাপ ৪) কাউন্টারের নাম অনুযায়ী বদলায়
- [x] Activation Key ও Activation আগের মতোই; Deactivate করলেও প্রোফাইল থাকে
- [x] কাউন্টারের তথ্য বর্তমানে শুধু Browser-এ (Local Storage); পরের ধাপে Login-এর সাথে সার্ভারে যাবে

## v1.2.1 — Ad 4th Prize-এর লেখা ঢেকে ফেলার ভুল ঠিক
- [x] **সমস্যা:** কিছু PDF-এ (4th Prize বাক্স একটু নিচে নেমে আসা / ফাঁকের রং সামান্য আলাদা) Ad-এর ওপরের সীমা ভুল করে অনেক ওপরে ধরা পড়ত, ফলে "for Seller ₹20/-" লেখা ঢেকে যেত
- [x] ওপরের সীমা এখন ব্যাকগ্রাউন্ডের নির্দিষ্ট রঙের ওপর নির্ভর করে না; যেকোনো হালকা একরঙা সারির ব্যান্ড চলে
- [x] খোঁজা হয় শুধু প্রত্যাশিত অনুপাত অনুযায়ী যেখানে ওপরের সীমা হওয়ার কথা তার আশপাশে (−৩% … +৫% পৃষ্ঠার উচ্চতা); দূরের ফাঁক ধরা হয় না
- [x] ফাঁকের ঠিক নিচে পুরোনো Ad-এর বর্ডার-লাইন থাকলেই তবে সেটি "আসল ফাঁক" (বাক্সের লেখার লাইনের মাঝের সরু ফাঁক বাদ)
- [x] নিশ্চিত না হলে হলুদ ⚠ বার্তা: "4th Prize-এর লেখা ঢাকা পড়ছে কি না দেখুন; পড়লে ধাপ ৬-এ Top একটু বাড়ান"
- [x] নতুন Test (`test_v121.py`): ফাঁকের রং আলাদা, ফাঁক নেই, বাক্স নিচে নামা — তিন অবস্থায় 4th Prize এলাকার একটি পিক্সেলও বদলায়নি

## v1.2.2 — আসল (নতুন নকশার) Result PDF-এ Ad-এর নিচ/ওপর ঠিকমতো বসা
- [x] **সমস্যা:** নতুন ধরনের PDF-এ (Ad সরাসরি 4th Prize-এর সবুজ ফিতের নিচে শুরু, মাঝে পুরো-চওড়া ফাঁক নেই; Ad আগের নমুনার চেয়ে ~৫.৫pt ছোট) নতুন Ad নিচে 5th Prize-এর নীল বারের ওপর উঠে লেখা ঢেকে দিচ্ছিল
- [x] ওপরের সীমা এখন প্রধানত **Ad-এর বাঁ/ডান কিনারার ভেতরের কলাম** ধরে ওপরে উঠে, যেখানে পৃষ্ঠার হালকা ব্যাকগ্রাউন্ড শুরু সেই বিন্দু থেকে মাপা হয় — ফাঁক থাকুক বা না থাকুক কাজ করে
- [x] আগের "ফাঁকা সারির ব্যান্ড" পদ্ধতি ও অনুপাত-পদ্ধতি এখন ব্যাকআপ হিসেবে আছে
- [x] নিচের সীমা = নীল বারের ঠিক আগের কালো রেখার শুরু (আগের মতোই); নতুন PDF-এ বার ও নিচের অংশ এক পিক্সেলও বদলায় না (Test)
- [x] নতুন Test: আসল PDF-এর Screenshot থেকে বানানো নমুনা (`real_like`) — ওপর, নিচ, 4th Prize এলাকা, বার সব অক্ষত

## v1.3.0 — নিজের লোগো + Google Login + ১৫ দিনের Trial (Phase 2)
### নিজের লোগো
- [x] Account details-এ "Own logo (optional)": PNG/JPG/WebP (≤৪ MB) → Browser-এই ছোট করে (সর্বোচ্চ ৪০০px, PNG) সংরক্ষণ; Preview, Remove, Cancel-এ বাতিল
- [x] লোগো থাকলে Prompt (Normal/Special, Gemini/ChatGPT সবকটি) AI-কে বলে "সংযুক্ত লোগো হুবহু বসাও, নতুন Emblem বানিও না"; Step 3-এ লোগো-টিপ ও "লোগো-ফাইল Download" বোতাম (ব্যবহারকারী Gemini/ChatGPT-তে Attach করবেন)
- [x] লোগো না থাকলে আগের মতো AI সোনালি Emblem বানায়
### Google Login ও Trial (Supabase; `js/cloud.js`, `supabase/schema.sql`)
- [x] config.js-এ `supabaseUrl`/`supabasePublishableKey` ফাঁকা থাকলে Cloud বন্ধ — অ্যাপ হুবহু আগের মতো (Activation Key)
- [x] চালু হলে: Session নেই → "Continue with Google" পর্দা (Google পাতায় সবসময় Account বাছাই); PKCE flow
- [x] নতুন ব্যবহারকারী → সার্ভারে নিজে ১৫ দিনের Trial (সার্ভারের ঘড়ি)। SQL ফাংশন `app_access()` অবস্থা বলে: trial / active / expired / blocked
- [x] Account চিপ: "Free trial · N days left" (≤৩ দিনে হলুদ সতর্কতা), "Subscribed ✓ — তারিখ পর্যন্ত"
- [x] মেয়াদ শেষ → Subscribe পর্দা: ₹69/মাস, WhatsApp 79089 84063-এ তৈরি-করা বার্তা (email সহ), "পেমেন্ট করেছি — আবার যাচাই করুন"
- [x] Blocked অ্যাকাউন্টের বার্তা; ইন্টারনেট/সার্ভার ত্রুটির আলাদা পর্দা ও "আবার চেষ্টা"
- [x] ইন্টারনেট না থাকলে শেষ ৭২ ঘণ্টার মধ্যে যাচাই-করা Trial/Active অবস্থায় চলে (offline চিহ্ন)
- [x] PDF তৈরির ঠিক আগে মেয়াদ আবার যাচাই (অ্যাপ খুলে রেখে মেয়াদ পার করলে আটকায়)
- [x] কাউন্টারের তথ্য ও লোগো সার্ভারে (profiles, শুধু নিজের সারি); Login-এ সার্ভারের তথ্য অগ্রাধিকার; সার্ভারে না থাকলে এই Browser-এর তথ্য উঠে যায়; Save-এ সার্ভারে সিঙ্ক + অবস্থা-বার্তা
- [x] Sign out: এই কম্পিউটার থেকে প্রোফাইল ও লোগো মোছে (সার্ভারে নিরাপদ)
- [x] পুরোনো Key-Activated ডিভাইস Login ছাড়াই আগের মতো চলে; Login পর্দা থেকে "Activation Key আছে?" লিঙ্ক
- [x] ডাটাবেস নিরাপত্তা (RLS): ব্যবহারকারী নিজের profile ছাড়া কিছু দেখে না; subscriptions ও payments বদলানো যায় না; ভুল ফোন/লোগো ধরন আটকায়
- [x] মালিকের SQL: `supabase/admin_queries.sql` (মেয়াদ যোগ, Trial বাড়ানো, Block, শিগগিরই-শেষ তালিকা, মাসের আয়)
- [x] গাইড: `SETUP_SUPABASE_BN.md`; ঐচ্ছিক `supabase/keepalive.yml`
- [x] সব জায়গায় Help: WhatsApp 79089 84063; মূল্য ₹69/মাস (config.js `cloud.priceMonthly`)
- [x] Tests: `test_v13.py` (৫১), `test_schema.py` (২৫, আসল PostgreSQL ১৬-এ)
### এখনও হয়নি (পরের ধাপ)
- [ ] Razorpay অটোমেটিক পেমেন্ট (Phase 3); Terms/Privacy পাতা; অ্যাডমিন পাতা; Trial-অপব্যবহার রোধ (ডিভাইস/ফোন সীমা)

