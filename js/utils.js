/* =====================================================================
   utils.js — ছোট সাহায্যকারী ফাংশন (কোনো Module এর ওপর নির্ভর করে না)
   ===================================================================== */
(function () {
  "use strict";
  const GLC = (window.GLC = window.GLC || {});

  const $ = (id) => document.getElementById(id);

  /** Safe element creator (innerHTML ব্যবহার করে না) */
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        const v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = v;
        else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? "" : String(v));
      });
    }
    (children || []).forEach((c) => {
      if (c === null || c === undefined) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  }

  /* ---------- টাকার হিসাব (Indian format) ---------- */
  /** 1234567.5 -> "12,34,567.50" */
  function formatINR(value) {
    const paise = Math.round(Number(value) * 100);
    if (!Number.isFinite(paise)) return "0.00";
    const neg = paise < 0;
    const abs = Math.abs(paise);
    const rupees = Math.floor(abs / 100);
    const ps = String(abs % 100).padStart(2, "0");
    let s = String(rupees);
    if (s.length > 3) {
      const last3 = s.slice(-3);
      let rest = s.slice(0, -3);
      rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
      s = rest + "," + last3;
    }
    return (neg ? "-" : "") + s + "." + ps;
  }

  /** Total = Base × Sem (পয়সায় পূর্ণসংখ্যা হিসাব করে ভাসমান ভুল এড়ানো হয়) */
  function calcTotal(base, sem) {
    const b = Number(base), s = Number(sem);
    if (!Number.isFinite(b) || !Number.isFinite(s)) return NaN;
    return (Math.round(b * 100) * s) / 100;
  }

  function humanSize(bytes) {
    if (!Number.isFinite(bytes)) return "";
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / 1024 / 1024).toFixed(2) + " MB";
  }

  /* ---------- SHA-256 (ছোট, নিজস্ব; পুরোনো/Non-secure context-এও চলে) ---------- */
  const sha256 = (function () {
    const primes = [];
    for (let n = 2; primes.length < 64; n++) if (primes.every((p) => n % p)) primes.push(n);
    const frac = (x) => x - Math.floor(x);
    const K = primes.map((p) => (frac(Math.pow(p, 1 / 3)) * 4294967296) | 0);
    const H0 = primes.slice(0, 8).map((p) => (frac(Math.pow(p, 1 / 2)) * 4294967296) | 0);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    return function (str) {
      const bytes = new TextEncoder().encode(str);
      const bitLen = bytes.length * 8;
      const padLen = (((bytes.length + 9 + 63) >> 6) << 6);
      const buf = new Uint8Array(padLen);
      buf.set(bytes);
      buf[bytes.length] = 0x80;
      const dv = new DataView(buf.buffer);
      dv.setUint32(padLen - 8, Math.floor(bitLen / 4294967296));
      dv.setUint32(padLen - 4, bitLen >>> 0);
      const H = H0.slice();
      const w = new Int32Array(64);
      for (let off = 0; off < padLen; off += 64) {
        for (let i = 0; i < 16; i++) w[i] = dv.getInt32(off + i * 4);
        for (let i = 16; i < 64; i++) {
          const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
          const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
          w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
        }
        let [a, b, c, d, e, f, g, h] = H;
        for (let i = 0; i < 64; i++) {
          const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
          const ch = (e & f) ^ (~e & g);
          const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
          const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
          const maj = (a & b) ^ (a & c) ^ (b & c);
          const t2 = (S0 + maj) | 0;
          h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
        }
        H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
        H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
      }
      return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
    };
  })();

  /* ---------- Canvas / Image ---------- */
  function canvasToBlob(canvas, type) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error("ছবি (PNG) তৈরি করা যায়নি। Image could not be created."))),
        type || "image/png"
      );
    });
  }

  function loadImageFromFile(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => resolve({ img, url });
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("এই ফাইলটি ছবি হিসেবে পড়া যাচ্ছে না। The file could not be read as an image."));
      };
      img.src = url;
    });
  }

  /** ctx.roundRect না থাকলে (পুরোনো Chrome) নিজস্ব path */
  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.arcTo(x + w, y, x + w, y + rad, rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
    ctx.lineTo(x + rad, y + h);
    ctx.arcTo(x, y + h, x, y + h - rad, rad);
    ctx.lineTo(x, y + rad);
    ctx.arcTo(x, y, x + rad, y, rad);
    ctx.closePath();
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    return url; // caller revokes later
  }

  GLC.Utils = { $, el, formatINR, calcTotal, humanSize, sha256, canvasToBlob, loadImageFromFile, roundRectPath, downloadBlob };
})();
