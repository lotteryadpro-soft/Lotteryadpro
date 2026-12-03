/* =====================================================================
   ads.js — Advertisement ছবি যাচাই ও Canvas-এ বসানো (v1.1)
   - ডিফল্টে ছবি এলাকা পুরো ভরাট করে টেনে (stretch) বসে — Gemini/ChatGPT যেকোনো মাপের ছবি দিলেও জায়গা ঠিক ভরে।
   - বেশি বিকৃতি (>১৫%) হলে সতর্কতা দেখায়, কিন্তু আটকায় না।
   - "অনুপাত ঠিক রাখুন" টিক দিলে ছবি টানা হয় না; পাশে/ওপর-নিচে ফাঁক থাকতে পারে।
   ===================================================================== */
(function () {
  "use strict";
  const GLC = (window.GLC = window.GLC || {});
  const MAX_BYTES = 40 * 1024 * 1024;
  const OK_TYPES = ["image/png", "image/jpeg", "image/webp"];
  const options = { keepProportion: false };
  const WARN_DISTORTION = 0.15;

  function expected(kind) {
    const c = GLC.CONFIG.canvas;
    return kind === "half" ? { w: c.halfW, h: c.halfH } : { w: c.fullW, h: c.fullH };
  }

  /**
   * @param {File} file
   * @param {"full"|"half"} kind
   * @returns {Promise<{ok:boolean, level:"ok"|"warn"|"error", message:string, entry:object|null}>}
   */
  async function inspect(file, kind) {
    const exp = expected(kind);
    if (!file) return { ok: false, level: "error", message: "কোনো ফাইল বাছা হয়নি।", entry: null };

    const type = (file.type || "").toLowerCase();
    const byName = /\.(png|jpe?g|webp)$/i.test(file.name || "");
    if (!OK_TYPES.includes(type) && !byName) {
      return { ok: false, level: "error", message: "শুধু PNG ছবি দিন (JPG/WEBP-ও চলবে)। This file is not a supported image.", entry: null };
    }
    if (file.size === 0) return { ok: false, level: "error", message: "ফাইলটি খালি (0 byte)।", entry: null };
    if (file.size > MAX_BYTES) return { ok: false, level: "error", message: "ছবিটি অনেক বড় (" + GLC.Utils.humanSize(file.size) + ")। ৪০ MB-এর ছোট ছবি দিন।", entry: null };

    let loaded;
    try {
      loaded = await GLC.Utils.loadImageFromFile(file);
    } catch (e) {
      return { ok: false, level: "error", message: e.message, entry: null };
    }
    const { img, url } = loaded;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    if (!iw || !ih) {
      URL.revokeObjectURL(url);
      return { ok: false, level: "error", message: "ছবির মাপ পড়া যায়নি।", entry: null };
    }

    const expRatio = exp.w / exp.h;
    const ratio = iw / ih;
    const diff = Math.abs(ratio / expRatio - 1);          // অনুপাতের তফাত
    const stretchPct = Math.round(Math.abs(expRatio / ratio - 1) * 100); // টানার পরিমাণ (%)
    const notes = [];
    let fit, level = "ok";
    let message;

    if (iw === exp.w && ih === exp.h) {
      fit = "exact";
      message = "✓ মাপ একদম ঠিক: " + iw + " × " + ih + " px.";
    } else if (diff <= GLC.CONFIG.ratioTolerance) {
      fit = "stretch";
      message = "✓ অনুপাত প্রায় ঠিক (" + iw + " × " + ih + " px)। আপনা-আপনি " + exp.w + " × " + exp.h + " মাপে বসানো হবে।";
    } else if (diff <= WARN_DISTORTION) {
      fit = "stretch";
      message = "✓ ছবি " + iw + " × " + ih + " px। জায়গা পুরো ভরাট করতে সামান্য টেনে বসানো হবে (প্রায় " + stretchPct + "%) — দেখতে কোনো অসুবিধা হবে না।";
    } else {
      fit = "stretch";
      level = "warn";
      message = "⚠ ছবি " + iw + " × " + ih + " px (অনুপাত " + ratio.toFixed(2) + ", দরকার প্রায় " + expRatio.toFixed(2) + ")। জায়গা ভরাট করতে ছবি প্রায় " + stretchPct + "% টানা হবে। গোল লোগো/লেখা বেশি চ্যাপ্টা বা লম্বা লাগলে Preview দেখুন; দরকারে Gemini-কে আবার বলুন বা 'অনুপাত ঠিক রাখুন' টিক দিন।";
    }
    if (iw < exp.w * 0.7) {
      level = "warn";
      notes.push("⚠ ছবির Resolution কম; Print-এ ঝাপসা দেখাতে পারে।");
    }
    if (type && type !== "image/png") {
      if (level === "ok") level = "warn";
      notes.push("ℹ PNG ফরম্যাট সবচেয়ে ভালো; এটি " + type.replace("image/", "").toUpperCase() + " ফরম্যাটে আছে।");
    }
    return {
      ok: true,
      level,
      message: [message].concat(notes).join(" "),
      entry: { file, img, url, kind, nat: { w: iw, h: ih }, fit, stretchPct }
    };
  }

  function release(entry) {
    if (entry && entry.url) {
      try { URL.revokeObjectURL(entry.url); } catch (e) { /* ignore */ }
      entry.url = null;
    }
  }

  /** entry.fit অনুযায়ী (x,y,w,h) আয়তক্ষেত্রে ছবি আঁকে */
  function draw(ctx, entry, x, y, w, h) {
    const img = entry.img;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    if (options.keepProportion) {
      ctx.fillStyle = GLC.CONFIG.areaFill;
      ctx.fillRect(x, y, w, h);
      const s = Math.min(w / entry.nat.w, h / entry.nat.h);
      const dw = entry.nat.w * s, dh = entry.nat.h * s;
      ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    } else {
      ctx.drawImage(img, x, y, w, h);
    }
    ctx.restore();
  }

  GLC.Ads = { inspect, release, draw, expected, options };
})();
