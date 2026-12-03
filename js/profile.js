/* =====================================================================
   profile.js — কাউন্টারের নিজস্ব তথ্য (Account details)  (v1.2)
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
      fileBase: name.replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "ADVERTISEMENT"
    };
  }

  GLC.Profile = { KEY, LIMITS, validate, get, save, clear, isComplete, forPrompt, initials };
})();
