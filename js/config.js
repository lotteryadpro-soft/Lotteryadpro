/* =====================================================================
   config.js  —  LotteryAdPro
   এই ফাইলে অ্যাপের নাম, মাপ ও ডিফল্ট মান থাকে।
   কাউন্টারের নাম/ফোন/ঠিকানা এখানে নেই — প্রতিটি ব্যবহারকারী পেজের ডানদিকের
   "Account details" বাক্সে নিজের তথ্য দেন (profile.js)।
   ===================================================================== */
window.GLC = window.GLC || {};

window.GLC.CONFIG = Object.freeze({
  appVersion: "1.3.1",

  /* ---- অ্যাপের পরিচয় ---- */
  product: Object.freeze({
    name: "LotteryAdPro",
    tagline: "Your Counter. Your Brand. Your Advertisement.",
    shortTitle: "Lottery Result & Advertisement Manager"
  }),

  /* ---- Advertisement canvas size (pixels, 300 DPI) ----
     উচ্চতা ৮৭২: PDF-এর পুরোনো Ad-এর জায়গার অনুপাত (২.৬৮) অনুযায়ী ঠিক করা। */
  canvas: Object.freeze({
    fullW: 2339,
    fullH: 872,
    halfW: 1169,
    halfH: 872
  }),

  /* ছবির অনুপাত ±৩% এর মধ্যে থাকলে আপনা-আপনি ঠিক মাপে বসানো হবে */
  ratioTolerance: 0.03,

  /* ---- Replacement Area (পৃষ্ঠার শতাংশ) ----
     Original Result PDF (A4) মেপে বের করা: পুরোনো Sikkim Ad + "4835 CROREPATIS"
     পটি পর্যন্ত। নিচের 5th Prize-এর নীল লাইন এই এলাকার বাইরে। */
  expectedPage: Object.freeze({ width: 595.32, height: 841.92 }),
  defaultArea: Object.freeze({
    left: 2.9021,
    top: 49.7434,
    width: 94.1153,
    height: 24.8289
  }),
  /* PDF-এ বসানোর সময় বাঁ/ডান/ওপরে সামান্য বাড়তি (pt) — পুরোনো Ad-এর সরু কিনারা ঢাকতে */
  bleedPt: 0.06,
  /* এলাকার পেছনের রং = Result PDF-এর নিজস্ব ব্যাকগ্রাউন্ড */
  areaFill: "#FFF3F3",
  areaStorageKey: "glc_area_v2",

  /* ---- Special Prize ---- */
  sems: Object.freeze([5, 10, 30, 50, 100, 200]),
  defaultSem: 10,
  prizeNameSuggestions: Object.freeze(["MORNING", "DAY", "EVENING"]),
  maxPrizeAmount: 100000000, // প্রতি Sem-এর সর্বোচ্চ Base Prize (১০ কোটি)

  /* ---- Activation ----
     এখানে Key সরাসরি নেই; শুধু Key-র SHA-256 ছাপ (hash) আছে।
     এটি Local Activation — শক্তিশালী License নয় (README দেখুন)। */
  activation: Object.freeze({
    storageKey: "glc_activation_v2",
    deviceKey: "glc_device_v2",
    salt: "8ee21d610cee0f50",
    keyHash: "cbf1231f768062ff5fceeee13bdcbd9a175a4305bf89a11b0b10eea1e9c93886",
    maxAttempts: 5,
    lockSeconds: 30
  }),

  /* ---- Cloud (Login + Trial + Subscription) — v1.3 ----
     supabaseUrl ও supabasePublishableKey ফাঁকা থাকলে Cloud বন্ধ: অ্যাপ আগের মতো শুধু Activation Key দিয়ে চলে।
     নিচের দুটি মান Supabase Dashboard থেকে নিয়ে বসান (SETUP_SUPABASE_BN.md দেখুন)।
     Publishable key (sb_publishable_...) ব্রাউজারে থাকাই নিরাপদ — Secret key কখনো এখানে বসাবেন না। */
  cloud: Object.freeze({
    supabaseUrl: "https://dlojpokpecyexywevaqd.supabase.co",
    supabasePublishableKey: "sb_publishable_CwO1J0wJ8Gx2pCsGg8VR0g__qxv_yjn",
    priceMonthly: 69,
    supportWhatsApp: "917908984063",
    supportDisplay: "79089 84063",
    accessCacheKey: "lap_access_cache_v1",
    offlineGraceHours: 72
  }),

  /* ---- ছবি তৈরির টুল ---- */
  tools: Object.freeze({
    gemini: Object.freeze({ label: "Gemini", url: "https://gemini.google.com/app" }),
    chatgpt: Object.freeze({ label: "ChatGPT", url: "https://chatgpt.com/" })
  }),
  defaultTool: "gemini",
  toolStorageKey: "glc_tool_v1",
  /* পুরোনো নাম (সামঞ্জস্যের জন্য) */
  chatgptUrl: "https://chatgpt.com/"
});
