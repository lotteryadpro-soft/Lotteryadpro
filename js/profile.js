/* =====================================================================
   profile.js — কাউন্টারের নিজস্ব তথ্য (Account details)  (v1.2 / লোগো v1.3)
   প্রতিটি ব্যবহারকারী নিজের কাউন্টারের নাম, Emblem-এর অক্ষর, ফোন নম্বর ও ঠিকানা দেয়।
   Prompt ও বিজ্ঞাপনে এই তথ্যই যায়। এই ধাপে তথ্য শুধু এই Browser-এ (Local Storage) থাকে;
   পরের ধাপে (Login চালু হলে) সার্ভারে সংরক্ষিত হবে।
   ===================================================================== */
(function () {
  "use strict";
  const GLC = (window.GLC = window.GLC || {});
  const KEY = "lap_profile_v1";
  let memory = null; // Local Storage কাজ না করলে সাময়িকভাবে এখানে

  const LIMITS = { main: [2, 28], sub: [0, 28], emblem: [2, 4], address: [8, 140] };

  /** একাধিক ফাঁকা জায়গা এক করে, লাইন-ভাঙা ও নিয়ন্ত্রণ অক্ষর সরায় */
  function clean(s) {
    return String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
  }

  /** ফোন নম্বর: শুধু অঙ্ক; +91 / 0 আগে থাকলে বাদ */
  function digits(s) {
    let d = String(s == null ? "" : s).replace(/\D+/g, "");
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
    return d;
  }

  /** কাউন্টারের নাম থেকে Emblem-এর প্রস্তাবিত অক্ষর (সর্বোচ্চ ৩) */
  function initials(main) {
    const words = clean(main).toUpperCase().replace(/[^A-Z0-9 ]/g, " ").split(" ").filter(Boolean);
    let s = words.map((w) => w.charAt(0)).join("");
    if (s.length < 2 && words[0]) s = words[0].slice(0, 2);
    return s.slice(0, 3);
  }

  /** ইনপুট যাচাই। ফেরত: { ok, errors:{field:msg}, value:{...পরিষ্কার মান} } */
  function validate(input) {
    const i = input || {};
    const v = {
      main: clean(i.main).toUpperCase(),
      sub: clean(i.sub).toUpperCase(),
      emblem: clean(i.emblem).toUpperCase().replace(/[^A-Z0-9]/g, ""),
      whatsapp: digits(i.whatsapp),
      contact: digits(i.contact),
      address: clean(i.address)
    };
    const e = {};
    if (v.main.length < LIMITS.main[0] || v.main.length > LIMITS.main[1]) e.main = "কাউন্টারের নাম " + LIMITS.main[0] + "–" + LIMITS.main[1] + " অক্ষরের মধ্যে লিখুন (যেমন GOOD LUCK)।";
    if (v.sub.length > LIMITS.sub[1]) e.sub = "নামের নিচের লাইন সর্বোচ্চ " + LIMITS.sub[1] + " অক্ষর।";
    if (v.emblem.length < LIMITS.emblem[0] || v.emblem.length > LIMITS.emblem[1]) e.emblem = "Emblem-এ " + LIMITS.emblem[0] + "–" + LIMITS.emblem[1] + "টি অক্ষর/সংখ্যা লিখুন (যেমন GLC)।";
    if (!/^[6-9]\d{9}$/.test(v.whatsapp)) e.whatsapp = "১০ অঙ্কের সঠিক মোবাইল নম্বর লিখুন (যেমন 9635658964)।";
    if (v.contact && !/^\d{8,12}$/.test(v.contact)) e.contact = "নম্বরটি ৮–১২ অঙ্কের হতে হবে। না থাকলে ফাঁকা রাখুন।";
    if (v.contact && v.contact === v.whatsapp) e.contact = "WhatsApp নম্বরের মতো একই নম্বর আবার দেবেন না। একটিই থাকলে এটি ফাঁকা রাখুন।";
    if (v.address.length < LIMITS.address[0] || v.address.length > LIMITS.address[1]) e.address = "ঠিকানা " + LIMITS.address[0] + "–" + LIMITS.address[1] + " অক্ষরের মধ্যে লিখুন।";
    return { ok: Object.keys(e).length === 0, errors: e, value: v };
  }

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* ignore */ }
    return memory;
  }

  /** সংরক্ষিত প্রোফাইল (যাচাই-করা) অথবা null */
  function get() {
    const raw = read();
    if (!raw) return null;
    const r = validate(raw);
    return r.ok ? r.value : null;
  }
  function isComplete() { return !!get(); }

  /** যাচাই করে সংরক্ষণ। ফেরত: validate()-এর ফল + stored:boolean */
  function save(input) {
    const r = validate(input);
    if (!r.ok) return r;
    memory = Object.assign({ v: 1 }, r.value);
    let stored = false;
    try {
      localStorage.setItem(KEY, JSON.stringify(memory));
      stored = true;
    } catch (e) { /* ignore */ }
    r.stored = stored;
    return r;
  }

  function clear() {
    memory = null;
    try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
  }


  /* ---------------- নিজের লোগো (ঐচ্ছিক) — v1.3 ----------------
     ফাইল নির্বাচন → Browser-এই ছোট করা (সর্বোচ্চ ৪০০px, PNG) → Local Storage-এ সংরক্ষণ।
     Login থাকলে একই লোগো সার্ভারেও যায় (cloud.js)। ছবি কখনো কোনো Script বা HTML হিসেবে চালানো হয় না। */
  const LOGO_KEY = "lap_logo_v1";
  const LOGO_MAX_PX = 400;
  const LOGO_MAX_FILE = 4 * 1024 * 1024;
  const LOGO_MAX_CHARS = 350000; // সার্ভারের সীমার সাথে মেলে
  let logoMemory = null;

  function isLogoData(s) { return typeof s === "string" && /^data:image\/png;base64,[A-Za-z0-9+\/=]+$/.test(s) && s.length <= LOGO_MAX_CHARS; }
  function getLogo() {
    let v = null;
    try { v = localStorage.getItem(LOGO_KEY); } catch (e) { /* ignore */ }
    v = v || logoMemory;
    return isLogoData(v) ? v : null;
  }
  function hasLogo() { return !!getLogo(); }
  /** সরাসরি Data URL বসান (সার্ভার থেকে আনার সময়)। অবৈধ হলে false */
  function setLogoData(d) {
    if (!isLogoData(d)) return false;
    logoMemory = d;
    try { localStorage.setItem(LOGO_KEY, d); } catch (e) { /* ignore */ }
    return true;
  }
  function clearLogo() {
    logoMemory = null;
    try { localStorage.removeItem(LOGO_KEY); } catch (e) { /* ignore */ }
  }
  /** File → ছোট PNG Data URL। ফেরত Promise<{ok, dataUrl?, error?}> */
  function logoFromFile(file) {
    return new Promise((resolve) => {
      if (!file) return resolve({ ok: false, error: "কোনো ফাইল বাছা হয়নি।" });
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return resolve({ ok: false, error: "শুধু PNG, JPG বা WebP ছবি দিন।" });
      if (file.size > LOGO_MAX_FILE) return resolve({ ok: false, error: "ছবিটি ৪ MB-এর বেশি বড়। ছোট ছবি দিন।" });
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          let w = img.naturalWidth, h = img.naturalHeight;
          if (!w || !h) throw new Error("empty");
          let scale = Math.min(1, LOGO_MAX_PX / Math.max(w, h));
          let out = null;
          for (let attempt = 0; attempt < 4 && !out; attempt++) {
            const cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
            const cv = document.createElement("canvas");
            cv.width = cw; cv.height = ch;
            cv.getContext("2d").drawImage(img, 0, 0, cw, ch);
            const d = cv.toDataURL("image/png");
            if (d.length <= LOGO_MAX_CHARS) out = d; else scale *= 0.75;
          }
          URL.revokeObjectURL(url);
          if (!out) return resolve({ ok: false, error: "ছবিটি খুব জটিল/বড়। সাধারণ একটি লোগো-ছবি দিন।" });
          resolve({ ok: true, dataUrl: out });
        } catch (e) {
          URL.revokeObjectURL(url);
          resolve({ ok: false, error: "ছবিটি পড়া যায়নি। অন্য ছবি দিন।" });
        }
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve({ ok: false, error: "ছবিটি পড়া যায়নি। অন্য ছবি দিন।" }); };
      img.src = url;
    });
  }
  /** Prompt-এ লোগোর ফাইলের নাম */
  function logoFileName(p) {
    const q = p || get();
    const base = q ? forPrompt(q).fileBase : "LOGO";
    return base + "_LOGO.png";
  }

  /** Prompt-এর জন্য তৈরি রূপ */
  function forPrompt(p) {
    const q = p || get();
    if (!q) return null;
    const name = (q.main + (q.sub ? " " + q.sub : "")).trim();
    return {
      main: q.main,
      sub: q.sub,
      name: name,
      emblem: q.emblem,
      whatsapp: q.whatsapp,
      contact: q.contact,
      address: q.address,
      hasLogo: hasLogo(),
      fileBase: name.replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "ADVERTISEMENT"
    };
  }

  GLC.Profile = { KEY, LIMITS, validate, get, save, clear, isComplete, forPrompt, initials,
    getLogo, hasLogo, setLogoData, clearLogo, logoFromFile, logoFileName, isLogoData };
})();
