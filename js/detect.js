/* =====================================================================
   detect.js — PDF-এর পুরোনো Advertisement এলাকা নিজে মাপা (v1.2.2)
   কীভাবে মাপে (পৃষ্ঠার ছবি দেখে, PDF-এর ভেতরের কোড নয়):
     নিচ  : 5th Prize-এর নীল বার খুঁজে, তার ঠিক ওপরের কালো রেখার শুরু
     ওপর : (v1.2.2) Ad-এর বাঁ/ডান কিনারার ভেতরের কলাম ধরে ওপরে উঠে পৃষ্ঠার হালকা ব্যাকগ্রাউন্ডে পৌঁছানোর বিন্দু;
           না পেলে প্রত্যাশিত জায়গার কাছে "ফাঁকা হালকা এক-রঙা সারির ব্যান্ড"-এর পরের সারি (v1.2.1: যেকোনো হালকা রং চলে)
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

    /* ---- ৩) Ad-এর ওপরের সীমা: "ফাঁকা হালকা সারির ব্যান্ড" (Ad ও ওপরের 4th Prize বাক্সের মাঝের ফাঁক) ----
       v1.2.1: ব্যাকগ্রাউন্ডের নির্দিষ্ট রঙের ওপর নির্ভর করে না — যেকোনো হালকা, এক-রঙা সারি-ই চলবে।
       আর খোঁজা হয় শুধু "প্রত্যাশিত অনুপাতে যেখানে ওপরের সীমা হওয়ার কথা" তার আশপাশে
       (এর ওপরের/দূরের ফাঁক ধরলে Ad ওপরের বাক্সের লেখা ঢেকে ফেলত — সেটাই v1.2.0-এর ভুল ছিল; v1.2.1-এ ঠিক করা)। */
    const ix0 = Math.round(W * 0.06), ix1 = Math.round(W * 0.94);
    // সারির তথ্য: u = সবচেয়ে বেশি রঙের ভাগ (০..১), light = সেই রং হালকা কি না
    const rowInfo = (y) => {
      const counts = new Map();
      let cnt = 0;
      for (let x = ix0; x < ix1; x += 2) {
        const i = (y * W + x) * 4;
        const k = (data[i] >> 3) + "," + (data[i + 1] >> 3) + "," + (data[i + 2] >> 3);
        counts.set(k, (counts.get(k) || 0) + 1); cnt++;
      }
      let best = null, bn = 0;
      counts.forEach((v, k) => { if (v > bn) { bn = v; best = k; } });
      if (!best || !cnt) return { u: 0, light: false };
      const c = best.split(",").map((n) => Number(n) * 8 + 4);
      return { u: bn / cnt, light: c[0] + c[1] + c[2] >= 600 };
    };
    const rowIsGap = (y) => { const r = rowInfo(y); return r.u >= 0.97 && r.light; };
    // ফাঁকের ঠিক নিচের সারিটি Ad-এর বর্ডার-লাইন কি না (একরঙা ও গাঢ়/রঙিন, হালকা নয়)
    // (কিনারার অ্যান্টি-অ্যালিয়াসিং এর জন্য নিচের ৪টি সারির যেকোনোটি হলেই চলে)
    const rowIsFrameLine = (y) => { const r = rowInfo(y); return r.u >= 0.6 && !r.light; };
    const frameBelow = (e) => { for (let k = 1; k <= 4; k++) if (rowIsFrameLine(e + k)) return true; return false; };
    // বাঁ-ডান এখনও মাপা হয়নি; প্রত্যাশিত চওড়া (পৃষ্ঠার %) থেকে প্রত্যাশিত উচ্চতা ও ওপরের সীমা
    const expHeightPx = (W * exp.width / 100) / expRatio;
    const expTop = bottom - Math.round(expHeightPx);
    const winUp = Math.round(H * 0.03), winDown = Math.round(H * 0.05);
    const yLo = Math.max(1, expTop - winUp), yHi = Math.min(bottom - Math.round(H * 0.12), expTop + winDown);
    // ফাঁকা-সারির "ব্যান্ড" (পরপর ≥৩ সারি) সংগ্রহ
    const bands = [];
    {
      let runStart = -1;
      for (let y = yLo; y <= yHi + 1; y++) {
        const g = y <= yHi && rowIsGap(y);
        if (g && runStart < 0) runStart = y;
        if (!g && runStart >= 0) { if (y - runStart >= 3) bands.push({ s: runStart, e: y - 1 }); runStart = -1; }
      }
    }
    let gapRow = -1, top = -1, topMethod = "gap";
    let weakGap = false;
    if (bands.length) {
      const byDist = (x, y) => Math.abs(x.e + 1 - expTop) - Math.abs(y.e + 1 - expTop);
      // সবচেয়ে নির্ভরযোগ্য: ফাঁকের ঠিক নিচে Ad-এর বর্ডার-লাইন আছে (ওপরের বাক্সের লেখার ফাঁক নয়)
      const strong = bands.filter((bd) => frameBelow(bd.e));
      if (strong.length) {
        strong.sort(byDist);
        gapRow = strong[0].e;
      } else {
        bands.sort(byDist);
        gapRow = bands[0].e;
        weakGap = true;
      }
      top = gapRow + 1;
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

    /* ---- ৪খ) (v1.2.2) বাঁ/ডান কিনারার ঠিক ভেতরের কলাম ধরে ওপরে ওঠা ----
       Ad-এর দুই পাশের ঠিক ওপরে পৃষ্ঠার হালকা ব্যাকগ্রাউন্ড টানা চলে, তারপর Ad-এর বর্ডার শুরু।
       তাই কিনারার ভেতরের কলাম ধরে নিচ থেকে ওপরে উঠলে প্রথম লম্বা হালকা অংশের ঠিক নিচের সারি = Ad-এর ওপরের সীমা।
       ওপরের বাক্সের সাথে মাঝখানে পুরো-চওড়া ফাঁক থাকুক বা না থাকুক (আসল PDF-এ থাকে না), এটা কাজ করে। */
    const lightPx = (x, y) => { const i = (y * W + x) * 4; return data[i] + data[i + 1] + data[i + 2] >= 690; };
    const needRun = Math.max(8, Math.round(H * 0.004));
    const colTop = (x) => {
      let run = 0, runBottom = -1;
      const yMin = Math.max(1, bottom - Math.round(H * 0.42));
      for (let y = bottom - Math.round(H * 0.10); y > yMin; y--) {
        if (lightPx(x, y)) {
          if (run === 0) runBottom = y;
          run++;
          if (run >= needRun) return runBottom + 1;
        } else run = 0;
      }
      return -1;
    };
    let edgeTop = -1;
    {
      const xs = [left + 3, left + 6, left + 9, right - 4, right - 7, right - 10];
      const tops = xs.filter((x) => x > 0 && x < W).map(colTop).filter((t) => t >= 0).sort((a, b) => a - b);
      if (tops.length >= 3 && tops[tops.length - 1] - tops[0] <= Math.max(6, Math.round(H * 0.004))) {
        const cand = tops[Math.floor(tops.length / 2)];
        const r = (right - left) / (bottom - cand);
        if (r > expRatio * 0.82 && r < expRatio * 1.22) edgeTop = cand;
      }
    }
    if (edgeTop >= 0) { top = edgeTop; topMethod = "edge"; weakGap = false; }

    /* ---- ৫) যাচাই ও সিদ্ধান্ত ---- */
    let confidence = "high";
    const width = right - left;
    if (top < 0) {
      // ফাঁকা সারি পাওয়া যায়নি -> প্রত্যাশিত অনুপাত থেকে উচ্চতা ধরি
      top = Math.round(bottom - width / expRatio);
      topMethod = "ratio";
      confidence = "medium";
      notes.push("Ad-এর ওপরের সীমা (ওপরের বাক্সের নিচের ফাঁক) পাওয়া যায়নি; আনুমানিক ধরা হয়েছে। Preview-তে 4th Prize-এর লেখা ঢাকা পড়ছে কি না দেখুন; পড়লে ধাপ ৬-এ Top একটু বাড়ান (Height কমবে)।");
    }
    if (weakGap && topMethod === "gap") {
      confidence = "medium";
      notes.push("Ad-এর ওপরের সীমা পুরোপুরি নিশ্চিত নয় — Preview-তে 4th Prize-এর লেখা ঢাকা পড়ছে কি না দেখে নিন।");
    }
    const height = bottom - top;
    const ratio = width / height;
    if (!(ratio > expRatio * 0.82 && ratio < expRatio * 1.22)) {
      if (topMethod !== "ratio") {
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
