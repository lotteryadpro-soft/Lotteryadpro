/* =====================================================================
   pdf-engine.js — PDF পড়া, পৃষ্ঠার ছবি দেখানো, নতুন PDF তৈরি
   - Original ফাইল কখনো বদলানো হয় না (সবসময় কপি নিয়ে কাজ)
   - pdf-lib: PDF সম্পাদনা | PDF.js: পৃষ্ঠার ছবি (Preview)
   ===================================================================== */
(function () {
  "use strict";
  const GLC = (window.GLC = window.GLC || {});
  const MAX_PDF_BYTES = 60 * 1024 * 1024;

  function libsReady() {
    const missing = [];
    if (!window.PDFLib) missing.push("pdf-lib (lib/pdf-lib.min.js)");
    if (!window.pdfjsLib) missing.push("PDF.js (lib/pdf.min.js)");
    return missing;
  }

  function setupWorker() {
    if (window.pdfjsLib && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = "lib/pdf.worker.min.js";
    }
  }

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex);
    const n = parseInt(m ? m[1] : "ffffff", 16);
    return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
  }

  /**
   * PDF ফাইল যাচাই করে পড়ে।
   * @returns {Promise<{bytes:Uint8Array, pageCount:number, width:number, height:number, rotate:number, pdfjsDoc:any}>}
   */
  async function load(file) {
    const missing = libsReady();
    if (missing.length) throw new Error("PDF Library লোড হয়নি: " + missing.join(", ") + "। Page Reload (F5) করুন।");
    setupWorker();

    if (!file) throw new Error("কোনো ফাইল বাছা হয়নি।");
    const isPdfName = /\.pdf$/i.test(file.name || "");
    const isPdfType = (file.type || "").toLowerCase() === "application/pdf";
    if (!isPdfName && !isPdfType) throw new Error("শুধু PDF ফাইল দিন। This is not a PDF file.");
    if (file.size === 0) throw new Error("ফাইলটি খালি (0 byte)।");
    if (file.size > MAX_PDF_BYTES) throw new Error("PDF ফাইলটি অনেক বড় (" + GLC.Utils.humanSize(file.size) + ")।");

    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const head = new TextDecoder("latin1").decode(bytes.subarray(0, Math.min(1024, bytes.length)));
    if (head.indexOf("%PDF-") === -1) throw new Error("এই ফাইলটি আসল PDF নয় (PDF header পাওয়া যায়নি)।");

    let libDoc;
    try {
      libDoc = await PDFLib.PDFDocument.load(bytes.slice());
    } catch (e) {
      const msg = String(e && e.message || e);
      if (/encrypt/i.test(msg)) throw new Error("PDF-টি Password/Encryption দিয়ে সুরক্ষিত। সুরক্ষা ছাড়া PDF দিন।");
      throw new Error("PDF পড়া যাচ্ছে না — ফাইলটি নষ্ট হতে পারে। (" + msg + ")");
    }
    const pageCount = libDoc.getPageCount();
    if (pageCount < 1) throw new Error("PDF-এ কোনো পৃষ্ঠা নেই।");
    const p0 = libDoc.getPage(0);
    const size = p0.getSize();
    const rotate = p0.getRotation().angle || 0;

    let pdfjsDoc;
    try {
      pdfjsDoc = await pdfjsLib.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise;
    } catch (e) {
      throw new Error("PDF Preview তৈরি করা যায়নি: " + (e && e.message || e));
    }
    return { bytes, pageCount, width: size.width, height: size.height, rotate, pdfjsDoc };
  }

  /** PDF.js দিয়ে একটি পৃষ্ঠা Canvas-এ আঁকে */
  async function renderPage(pdfjsDoc, pageNumber, targetWidth, canvas) {
    const page = await pdfjsDoc.getPage(pageNumber);
    const v1 = page.getViewport({ scale: 1 });
    const scale = targetWidth / v1.width;
    const viewport = page.getViewport({ scale });
    const cv = canvas || document.createElement("canvas");
    cv.width = Math.round(viewport.width);
    cv.height = Math.round(viewport.height);
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, cv.width, cv.height);
    await page.render({ canvasContext: ctx, viewport }).promise;
    return cv;
  }

  /** bytes থেকে সরাসরি একটি পৃষ্ঠার ছবি (Updated PDF Preview) */
  async function renderBytes(bytes, pageNumber, targetWidth, canvas) {
    setupWorker();
    const doc = await pdfjsLib.getDocument({ data: bytes.slice(), isEvalSupported: false }).promise;
    try {
      return await renderPage(doc, pageNumber, targetWidth, canvas);
    } finally {
      try { doc.destroy(); } catch (e) { /* ignore */ }
    }
  }

  /** শতাংশ -> PDF point (pdf-lib-এর নিচ-বাঁ মূলবিন্দু) */
  function areaToRect(area, pageW, pageH) {
    const w = (pageW * area.width) / 100;
    const h = (pageH * area.height) / 100;
    const x = (pageW * area.left) / 100;
    const yTop = (pageH * area.top) / 100;
    return { x, y: pageH - yTop - h, w, h, yTop };
  }

  function validateArea(a) {
    const vals = [a.left, a.top, a.width, a.height];
    if (!vals.every((v) => typeof v === "number" && Number.isFinite(v))) return "Area-র চারটি ঘরেই সংখ্যা লিখুন।";
    if (a.left < 0 || a.top < 0) return "Left ও Top ০ বা তার বেশি হতে হবে।";
    if (a.width < 1 || a.height < 1) return "Width ও Height কমপক্ষে ১% হতে হবে।";
    if (a.left + a.width > 100.0001) return "Left + Width ১০০%-এর বেশি; এলাকা পৃষ্ঠার বাইরে চলে যাচ্ছে।";
    if (a.top + a.height > 100.0001) return "Top + Height ১০০%-এর বেশি; এলাকা পৃষ্ঠার বাইরে চলে যাচ্ছে।";
    return "";
  }

  /**
   * নতুন PDF তৈরি।
   * @param {Uint8Array} origBytes  আসল PDF (বদলানো হয় না)
   * @param {number} pageIndex      0-based
   * @param {{left,top,width,height}} area
   * @param {HTMLCanvasElement} composite  ২৩৩৯×৮৭২ ছবি
   * @param {(pct:number,label:string)=>void} onProgress
   * @param {{stretch?:boolean, bleed?:number}} options  stretch (ডিফল্ট true), bleed (pt)
   * @returns {Promise<{bytes:Uint8Array, placement:object}>}
   */
  async function build(origBytes, pageIndex, area, composite, onProgress, options) {
    const progress = onProgress || function () {};
    const err = validateArea(area);
    if (err) throw new Error(err);

    progress(8, "PDF খোলা হচ্ছে…");
    const pdfDoc = await PDFLib.PDFDocument.load(origBytes.slice());
    const pages = pdfDoc.getPages();
    if (pageIndex < 0 || pageIndex >= pages.length) throw new Error("এই পৃষ্ঠা নম্বর PDF-এ নেই।");
    const page = pages[pageIndex];
    const { width, height } = page.getSize();
    const r = areaToRect(area, width, height);

    progress(25, "ছবি (PNG) প্রস্তুত হচ্ছে…");
    const blob = await GLC.Utils.canvasToBlob(composite, "image/png");
    const pngBytes = new Uint8Array(await blob.arrayBuffer());

    progress(45, "ছবি PDF-এ বসানো হচ্ছে…");
    const png = await pdfDoc.embedPng(pngBytes);

    // বসানোর নিয়ম: ডিফল্টে এলাকা পুরো ভরাট করে টেনে বসানো (stretch) — Lottery PDF-এ মুখের ছবি নেই, তাই বিকৃতি সমস্যা নয়।
    // opts.stretch === false হলে অনুপাত ঠিক রেখে মাঝখানে বসে।
    const opts = Object.assign({ stretch: true, bleed: GLC.CONFIG.bleedPt }, options || {});
    const b = Math.max(0, Number(opts.bleed) || 0);
    // সামান্য (≈০.০৬pt) বাইরে বাড়ানো: বাঁ/ডান/ওপরে — যাতে পুরোনো Ad-এর সরু কিনারা উঁকি না দেয়। নিচে নয় (নীল বার অক্ষত)।
    const fx = Math.max(0, r.x - b), fy = r.y, fw = Math.min(width, r.x + r.w + b) - fx, fh = Math.min(height, r.y + r.h + b) - fy;
    let dx, dy, dw, dh;
    if (opts.stretch) {
      dx = fx; dy = fy; dw = fw; dh = fh;
    } else {
      const s = Math.min(r.w / composite.width, r.h / composite.height);
      dw = composite.width * s; dh = composite.height * s;
      dx = r.x + (r.w - dw) / 2; dy = r.y + (r.h - dh) / 2;
    }

    const c = hexToRgb(GLC.CONFIG.areaFill);
    page.drawRectangle({ x: fx, y: fy, width: fw, height: fh, color: PDFLib.rgb(c.r, c.g, c.b), borderWidth: 0 });
    page.drawImage(png, { x: dx, y: dy, width: dw, height: dh });

    progress(70, "নতুন PDF সংরক্ষণ হচ্ছে…");
    const out = await pdfDoc.save();

    progress(88, "তৈরি PDF যাচাই করা হচ্ছে…");
    const check = await PDFLib.PDFDocument.load(out.slice());
    if (check.getPageCount() !== pages.length) throw new Error("যাচাই ব্যর্থ: পৃষ্ঠার সংখ্যা মেলেনি।");
    if (out.length < 1000) throw new Error("যাচাই ব্যর্থ: তৈরি ফাইল অস্বাভাবিক ছোট।");

    return { bytes: out, placement: { x: dx, y: dy, w: dw, h: dh, area: r, page: { width, height }, stretch: !!opts.stretch } };
  }

  GLC.Pdf = { load, renderPage, renderBytes, areaToRect, validateArea, build, libsReady };
})();
