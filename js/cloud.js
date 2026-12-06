/* =====================================================================
   cloud.js — Login (Google) + 15 দিনের Trial + Subscription + কাউন্টারের তথ্য সার্ভারে (v1.3)
   - Supabase ব্যবহার করে (lib/supabase.min.js)। config.js-এ supabaseUrl/Key ফাঁকা থাকলে পুরোটাই বন্ধ।
   - Trial/মেয়াদের হিসাব সার্ভারের ঘড়িতে হয় (SQL ফাংশন app_access)। ব্রাউজারে তারিখ বদলে লাভ নেই।
   - Result PDF বা তৈরি ছবি কখনো সার্ভারে যায় না; সার্ভারে যায় শুধু email, কাউন্টারের তথ্য ও লোগো।
   ===================================================================== */
(function () {
  "use strict";
  const GLC = (window.GLC = window.GLC || {});
  const cfg = () => GLC.CONFIG.cloud;
  let client = null;
  let session = null;

  function enabled() {
    const c = cfg();
    return !!(c && c.supabaseUrl && c.supabasePublishableKey && window.supabase && typeof window.supabase.createClient === "function");
  }

  function init() {
    if (client) return client;
    if (!enabled()) throw new Error("Cloud চালু নেই।");
    client = window.supabase.createClient(cfg().supabaseUrl, cfg().supabasePublishableKey, {
      auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    return client;
  }

  /** নেটওয়ার্ক/ইন্টারনেট সমস্যা কি না (সার্ভার "না" বলেনি, পৌঁছানোই যায়নি) */
  function isNetworkError(e) {
    if (!e) return false;
    const m = String(e.message || e).toLowerCase();
    if (e.status === 0) return true;
    if (e.status && e.status >= 400 && e.status < 500) return false;
    return /failed to fetch|networkerror|network request failed|load failed|fetch|timeout|offline/.test(m) || e.name === "AuthRetryableFetchError";
  }

  function cleanUrl() {
    try {
      if (/[?&](code|error|error_description)=/.test(location.search) || /access_token|error_description/.test(location.hash)) {
        history.replaceState(null, "", location.pathname);
      }
    } catch (e) { /* ignore */ }
  }

  async function getSession() {
    const { data, error } = await init().auth.getSession();
    if (error) throw error;
    session = data.session || null;
    if (session) cleanUrl();
    return session;
  }

  function userEmail() {
    return session && session.user ? session.user.email || "" : "";
  }
  function userId() {
    return session && session.user ? session.user.id : "";
  }

  async function signInGoogle() {
    const redirectTo = location.origin + location.pathname;
    const { error } = await init().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: redirectTo, queryParams: { prompt: "select_account" } }
    });
    if (error) throw error;
  }

  async function signOut() {
    try { await init().auth.signOut(); } catch (e) { /* ignore */ }
    session = null;
    try { localStorage.removeItem(cfg().accessCacheKey); } catch (e) { /* ignore */ }
  }

  /* ---------------- ঢোকার অনুমতি ---------------- */
  function readCache() {
    try { return JSON.parse(localStorage.getItem(cfg().accessCacheKey) || "null"); } catch (e) { return null; }
  }
  function writeCache(a) {
    try {
      localStorage.setItem(cfg().accessCacheKey, JSON.stringify({
        uid: userId(), email: a.email || userEmail(), status: a.status,
        untilMs: a.until ? Date.parse(a.until) : 0, checkedAt: Date.now()
      }));
    } catch (e) { /* ignore */ }
  }

  /** সার্ভার থেকে অবস্থা: {status:'trial'|'active'|'expired'|'blocked', days_left, until, ...}। নেটওয়ার্ক না থাকলে throw {offline:true} */
  async function access() {
    const { data, error, status } = await init().rpc("app_access");
    if (error) {
      const e = new Error(error.message || "app_access failed");
      e.status = status;                                   // HTTP ধাপ ফলাফলের সাথে আসে, error-এ নয়
      e.offline = isNetworkError({ message: error.message, status: status });
      throw e;
    }
    if (!data || typeof data !== "object" || !data.status) throw new Error("সার্ভার থেকে সঠিক উত্তর আসেনি।");
    if (data.status === "anonymous") { const e = new Error("Login বাতিল"); e.anonymous = true; throw e; }
    writeCache(data);
    return data;
  }

  /** ইন্টারনেট না থাকলে: শেষবার সার্ভার যা বলেছিল (trial/active ও মেয়াদ বাকি, offlineGraceHours-এর মধ্যে) তাতেই চলতে দেওয়া */
  function offlineGrace() {
    const c = readCache();
    if (!c || c.uid !== userId()) return null;
    if (c.status !== "trial" && c.status !== "active") return null;
    const ageH = (Date.now() - c.checkedAt) / 3600000;
    if (ageH > cfg().offlineGraceHours || ageH < -1) return null;
    if (!(c.untilMs > Date.now())) return null;
    return {
      status: c.status, email: c.email, until: new Date(c.untilMs).toISOString(), offline: true,
      days_left: Math.max(0, Math.ceil((c.untilMs - Date.now()) / 86400000))
    };
  }

  /* ---------------- কাউন্টারের তথ্য (profiles) ---------------- */
  /** সার্ভারের সংরক্ষিত তথ্য, না থাকলে null */
  async function loadProfile() {
    const { data, error, status } = await init().from("profiles").select("main,sub,emblem,whatsapp,contact,address,logo").maybeSingle();
    if (error) { const e = new Error(error.message); e.status = status; e.offline = isNetworkError({ message: error.message, status: status }); throw e; }
    return data || null;
  }
  /** p = যাচাই-করা তথ্য (Profile.get()); logo = Data URL বা null */
  async function saveProfile(p, logo) {
    const row = {
      user_id: userId(), main: p.main, sub: p.sub || "", emblem: p.emblem, whatsapp: p.whatsapp,
      contact: p.contact || "", address: p.address, logo: logo || null, updated_at: new Date().toISOString()
    };
    const { error, status } = await init().from("profiles").upsert(row, { onConflict: "user_id" });
    if (error) { const e = new Error(error.message); e.status = status; e.offline = isNetworkError({ message: error.message, status: status }); throw e; }
    return true;
  }

  GLC.Cloud = { enabled, init, getSession, signInGoogle, signOut, access, offlineGrace, loadProfile, saveProfile, userEmail, userId, isNetworkError };
})();
