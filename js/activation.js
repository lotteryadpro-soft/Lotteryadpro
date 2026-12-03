/* =====================================================================
   activation.js — Local (ব্রাউজার-ভিত্তিক) Activation
   - Key সরাসরি কোডে নেই; শুধু SHA-256 ছাপ আছে।
   - Device ID = এই ব্রাউজারের জন্য এলোমেলো ID (MAC Address নয়)।
   - এটি শক্তিশালী License নয়; কেউ চাইলে Bypass করতে পারে।
   ===================================================================== */
(function () {
  "use strict";
  const GLC = (window.GLC = window.GLC || {});
  const cfg = () => GLC.CONFIG.activation;

  let failCount = 0;
  let lockedUntil = 0;

  function storageOk() {
    try {
      const k = "__glc_test__";
      localStorage.setItem(k, "1");
      localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  function normalizeKey(k) {
    return String(k || "").replace(/\s+/g, "").toUpperCase();
  }

  function hashKey(k) {
    return GLC.Utils.sha256(cfg().salt + ":" + normalizeKey(k));
  }

  function getDeviceId() {
    let id = null;
    try { id = localStorage.getItem(cfg().deviceKey); } catch (e) { /* ignore */ }
    if (!id) {
      if (window.crypto && crypto.randomUUID) id = crypto.randomUUID();
      else {
        const a = new Uint8Array(16);
        (window.crypto || window.msCrypto).getRandomValues(a);
        id = Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
      }
      try { localStorage.setItem(cfg().deviceKey, id); } catch (e) { /* ignore */ }
    }
    return id;
  }

  function readRecord() {
    try {
      return JSON.parse(localStorage.getItem(cfg().storageKey) || "null");
    } catch (e) {
      return null;
    }
  }

  function isActivated() {
    const r = readRecord();
    return !!r && r.keyHash === cfg().keyHash && r.device === getDeviceId();
  }

  /** @returns {{ok:boolean, message:string}} */
  function activate(rawKey) {
    if (!storageOk()) {
      return { ok: false, message: "এই ব্রাউজারে Local Storage বন্ধ আছে। Incognito/Private Window বন্ধ করে সাধারণ Chrome-এ খুলুন। (Browser storage is blocked.)" };
    }
    const now = Date.now();
    if (now < lockedUntil) {
      const s = Math.ceil((lockedUntil - now) / 1000);
      return { ok: false, message: "অনেকবার ভুল Key দেওয়া হয়েছে। " + s + " সেকেন্ড পরে আবার চেষ্টা করুন." };
    }
    if (!normalizeKey(rawKey)) return { ok: false, message: "Activation Key লিখুন। Please enter the key." };

    if (hashKey(rawKey) !== cfg().keyHash) {
      failCount += 1;
      if (failCount >= cfg().maxAttempts) {
        failCount = 0;
        lockedUntil = now + cfg().lockSeconds * 1000;
        return { ok: false, message: "ভুল Key। " + cfg().lockSeconds + " সেকেন্ডের জন্য আটকে রাখা হলো।" };
      }
      return { ok: false, message: "Incorrect activation key. Key ঠিকভাবে (বড় হাতের অক্ষরে, ড্যাশসহ) লিখুন।" };
    }
    failCount = 0;
    try {
      localStorage.setItem(cfg().storageKey, JSON.stringify({
        v: 2,
        keyHash: cfg().keyHash,
        device: getDeviceId(),
        activatedAt: new Date().toISOString()
      }));
    } catch (e) {
      return { ok: false, message: "Activation সংরক্ষণ করা যায়নি: " + e.message };
    }
    return { ok: true, message: "Activation successful. সফলভাবে চালু হয়েছে।" };
  }

  function deactivate() {
    try { localStorage.removeItem(cfg().storageKey); } catch (e) { /* ignore */ }
  }

  function describe() {
    const r = readRecord();
    const id = getDeviceId();
    const date = r && r.activatedAt ? new Date(r.activatedAt).toLocaleDateString("en-GB") : "";
    return "Activated" + (date ? " on " + date : "") + " • Device ID: " + id.slice(0, 8).toUpperCase();
  }

  GLC.Activation = { isActivated, activate, deactivate, describe, getDeviceId, hashKey, storageOk };
})();
