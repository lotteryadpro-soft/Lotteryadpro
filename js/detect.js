/* =====================================================================
   detect.js — PDF-এর পুরোনো Advertisement এলাকা নিজে মাপা (v1.1)
   কীভাবে মাপে (পৃষ্ঠার ছবি দেখে, PDF-এর ভেতরের কোড নয়):
     নিচ  : 5th Prize-এর নীল বার খুঁজে, তার ঠিক ওপরের কালো রেখার শুরু
     ওপর : নীল বারের ওপর থেকে ওপরে উঠে প্রথম "ফাঁকা ব্যাকগ্রাউন্ড সারি"-র পরের সারি
     বাঁ/ডান : দুই পাশের ফ্রেম-লাইনের ভেতরের কিনারা
   নিশ্চিত না হলে (confidence কম) ব্যবহারকারীকে জানায় ও সংরক্ষিত/ডিফল্ট মান ব্যবহার হয়।
   সব কাজ এই Browser-এই হয়; কিছু বাইরে যায় না।
   ===================================================================== */
(function () {
  "use strict";
  const GLC = (window.GLC = window.GLC || {});

  const BAR = [0, 102, 204];        // 5th Prize-এর নীল বার
  const DEFAULT_BG = [255, 243, 243];
  const WHITE = [255, 255, 255];

  function dist(r, g, b, c) {
    return Math.abs(r - c[0]) + Math.abs(g - c[1]) + Math.abs(b - c[2]);
  }

  /**
   * @param {HTMLCanvasElement} canvas  পৃষ্ঠার ছবি (যেকোনো রেজোলিউশন)
   * @param {{left,top,width,height}} expected  প্রত্যাশিত Area (শতাংশ) — তুলনা/ফল-ব্যাকের জন্য
   * @returns {{ok:boolean, confidence:"high"|"medium"|"low", area:object|null, notes:string[], pt?:object}}
   */
  function analyze(canvas, expected) {
    const notes = [];
    const W = canvas.width, H = canvas.height;
    let data;
    try {
      data = canvas.getContext("2d").getImageData(0, 0, W, H).data;
    } catch (e) {
      return { ok: false, confidence: "low", area: null, notes: ["পৃষ্ঠার ছবি পড়া যায়নি: " + e.message] };
    }
    const px = (x, y) => { const i = (y * W + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
    const exp = expected || GLC.CONFIG.defaultArea;
    const expRatio = GLC.CONFIG.defaultArea.width * GLC.CONFIG.expectedPage.width /
      (GLC.CONFIG.defaultArea.height * GLC.CONFIG.expectedPage.height); // ≈ ২.৬৮

    /* ---- ১) নীল বার (নিচের সীমা) ---- */
    const xa = Math.round(W * 0.12), xb = Math.round(W * 0.88);
    const span = xb - xa;
    let barTop = -1;
    const yStart = Math.round(H * 0.5), yEnd = Math.round(H * 0.9);
    for (let y = yStart; y < yEnd; y++) {
      let n = 0;
      for (let x = xa; x < xb; x += 2) {
        const i = (y * W + x) * 4;
        if (dist(data[i], data[i + 1], data[i + 2], BAR) < 45) n++;
      }
      if (n / (span / 2) >= 0.6) { barTop = y; break; }
    }
    if (barTop < 0) {
      return { ok: false, confidence: "low", area: null, notes: ["5th Prize-এর নীল বার পাওয়া যায়নি — পৃষ্ঠার নকশা বদলে গেছে হতে পারে।"] };
    }
    // বারের ঠিক ওপরের কালো রেখা Ad-এর অংশ ধরা হয় (পুরোনো Ad-এর বর্ডার) — রেখার শুরু = নিচের সীমা
    let bottom = barTop;
    for (let y = barTop - 1; y > barTop - Math.max(6, Math.round(H * 0.004)); y--) {
      let dark = 0, cnt = 0;
      for (let x = xa; x < xb; x += 4) {
        const i = (y * W + x) * 4;
        cnt++;
        if (data[i] + data[i + 1] + data[i + 2] < 290) dark++;
      }
      if (dark / cnt >= 0.8) bottom = y; else break;
    }

    /* ---- ২) পটভূমির রং (বারের নিচের অংশের সবচেয়ে বেশি রং) ---- */
    let bg = DEFAULT_BG;
    {
      const counts = new Map();
      const y0 = Math.min(H - 1, barTop + Math.round(H * 0.012)), y1 = Math.min(H, y0 + Math.round(H * 0.04));
      for (let y = y0; y < y1; y += 2) {
        for (let x = xa; x < xb; x += 3) {
          const i = (y * W + x) * 4;
          const k = (data[i] >> 2) + "," + (data[i + 1] >> 2) + "," + (data[i + 2] >> 2);
          counts.set(k, (counts.get(k) || 0) + 1);
        }
      }
      let best = null, bn = 0;
      counts.forEach((v, k) => { if (v > bn) { bn = v; best = k; } });
      if (best) {
        const p = best.split(",").map((n) => Number(n) * 4 + 2);
        // চেনা ব্যাকগ্রাউন্ডের কাছাকাছি হলে সেটাই নিই, নইলে যা পেলাম
        bg = dist(p[0], p[1], p[2], DEFAULT_BG) < 40 ? DEFAULT_BG : p;
      }
    }

    /* ---- ৩) ফাঁকা ব্যাকগ্রাউন্ড সারি খুঁজে ওপরের সীমা ---- */
    const isBgRow = (y, x0, x1) => {
      let ok = 0, cnt = 0;
      for (let x = x0; x < x1; x += 2) {
        const i = (y * W + x) * 4;
        cnt++;
        if (dist(data[i], data[i + 1], data[i + 2], bg) <= 6) ok++;
      }
      return cnt > 0 && ok / cnt >= 0.98;
    };
    const ix0 = Math.round(W * 0.06), ix1 = Math.round(W * 0.94);
    let gapRow = -1;
    const minY = Math.max(0, bottom - Math.round(H * 0.34));
    for (let y = bottom - Math.round(H * 0.15); y > minY; y--) {
      if (isBgRow(y, ix0, ix1)) { gapRow = y; break; }
    }
    // Ad-এর উচ্চতা (পৃষ্ঠার %) সম্ভাব্য সীমার মধ্যে কি না দেখি
    let top = -1, topMethod = "gap";
    if (gapRow >= 0) {
      top = gapRow + 1;
      // গ্যাপের নিচে আরও ফাঁকা সারি থাকলে সেগুলো পেরিয়ে প্রথম "আসল" সারিতে
      while (top < bottom - 5 && isBgRow(top, ix0, ix1)) top++;
    }

    /* ---- ৪) বাঁ-ডান ফ্রেম-লাইন (গ্যাপ সারি ও নীল-বারের নিচের সারি থেকে) ---- */
    const edgeRows = [];
    if (gapRow >= 0) for (let y = Math.max(0, gapRow - 3); y <= gapRow; y++) edgeRows.push(y);
    const belowStart = Math.min(H - 1, barTop + Math.round(H * 0.003));
    for (let y = belowStart; y < Math.min(H, belowStart + 3); y++) edgeRows.push(y);
    // নীল বারের ওপরের/নিচের সারিতে বার নিজেই বাঁ-ডান কিনারা পর্যন্ত যায়; তাই বার-সারিতেও চেষ্টা
    for (let y = barTop + 2; y < barTop + 5 && y < H; y++) edgeRows.push(y);

    function leftEdgeIn(y, bgc) {
      // বাঁ থেকে: সাদা মার্জিন -> ফ্রেম-লাইন -> ভেতরের রং। ভেতরের কিনারার x ফেরত
      let x = 0;
      const lim = Math.round(W * 0.15);
      while (x < lim && dist(...px(x, y), WHITE) < 10) x++;
      if (x >= lim) return -1;
      // ফ্রেম-লাইনের ভেতরে ঢুকলাম; লাইন শেষ = ভেতরের রং শুরু (bgc বা নীল বার)
      let guard = 0;
      while (x < lim && guard < 60) {
        const c = px(x, y);
        if (dist(...c, bgc) < 14 || dist(...c, BAR) < 40) return x;
        x++; guard++;
      }
      return -1;
    }
    function rightEdgeIn(y, bgc) {
      let x = W - 1;
      const lim = W - Math.round(W * 0.15);
      while (x > lim && dist(...px(x, y), WHITE) < 10) x--;
      if (x <= lim) return -1;
      let guard = 0;
      while (x > lim && guard < 60) {
        const c = px(x, y);
        if (dist(...c, bgc) < 14 || dist(...c, BAR) < 40) return x + 1; // x পর্যন্ত ভেতরের রং; কিনারা = x+1
        x--; guard++;
      }
      return -1;
    }
    const lefts = [], rights = [];
    edgeRows.forEach((y) => {
      const l = leftEdgeIn(y, bg), r = rightEdgeIn(y, bg);
      if (l >= 0) lefts.push(l);
      if (r >= 0) rights.push(r);
    });
    const median = (a) => { const s = a.slice().sort((p, q) => p - q); return s[Math.floor(s.length / 2)]; };
    if (!lefts.length || !rights.length) {
      return { ok: false, confidence: "low", area: null, notes: ["বাঁ/ডান ফ্রেম-লাইন পাওয়া যায়নি।"] };
    }
    const left = median(lefts), right = median(rights);

    /* ---- ৫) যাচাই ও সিদ্ধান্ত ---- */
    let confidence = "high";
    const width = right - left;
    if (top < 0) {
      // ফাঁকা সারি পাওয়া যায়নি -> প্রত্যাশিত অনুপাত থেকে উচ্চতা ধরি
      top = Math.round(bottom - width / expRatio);
      topMethod = "ratio";
      confidence = "medium";
      notes.push("Ad-এর ওপরের সীমা সরাসরি পাওয়া যায়নি; প্রচলিত অনুপাত থেকে ধরা হয়েছে — Preview দেখে নিন।");
    }
    const height = bottom - top;
    const ratio = width / height;
    if (!(ratio > expRatio * 0.82 && ratio < expRatio * 1.22)) {
      if (topMethod === "gap") {
        // ওপরের সীমা সন্দেহজনক -> অনুপাত থেকে
        top = Math.round(bottom - width / expRatio);
        topMethod = "ratio";
        confidence = "medium";
        notes.push("মাপা উচ্চতা স্বাভাবিকের চেয়ে আলাদা মনে হওয়ায় প্রচলিত অনুপাত ব্যবহার করা হয়েছে — Preview দেখে নিন।");
      } else {
        return { ok: false, confidence: "low", area: null, notes: ["মাপা এলাকার আকার অস্বাভাবিক।"] };
      }
    }
    const wPct = (width / W) * 100, hPct = ((bottom - top) / H) * 100;
    const area = { left: (left / W) * 100, top: (top / H) * 100, width: wPct, height: hPct };
    const sane = area.width > 80 && area.width <= 100 && area.height > 12 && area.height < 40 && area.top > 25 && area.top < 70;
    if (!sane) return { ok: false, confidence: "low", area: null, notes: ["মাপা এলাকা সম্ভাব্য সীমার বাইরে।"] };

    // প্রত্যাশিত মান থেকে কতটা আলাদা?
    const dev = Math.max(Math.abs(area.left - exp.left), Math.abs(area.top - exp.top),
      Math.abs(area.width - exp.width), Math.abs(area.height - exp.height));
    if (dev > 3) {
      if (confidence === "high") confidence = "medium";
      notes.push("মাপা এলাকা পুরোনো (নমুনা) মান থেকে অনেক আলাদা (" + dev.toFixed(1) + "%)। PDF-এর নকশা বদলেছে হতে পারে — Preview দেখে নিন।");
    }
    return { ok: true, confidence, area, notes, method: topMethod,
      px: { left, top, right, bottom, barTop, W, H } };
  }

  /** PDF.js পৃষ্ঠা -> ছবি -> analyze */
  async function detectPage(pdfjsDoc, pageNumber, expected) {
    const cv = await GLC.Pdf.renderPage(pdfjsDoc, pageNumber, 3000);
    const res = analyze(cv, expected);
    cv.width = cv.height = 0; // মেমোরি ছাড়ি
    return res;
  }

  GLC.Detect = { analyze, detectPage };
})();
