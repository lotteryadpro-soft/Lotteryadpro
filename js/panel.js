/* =====================================================================
   panel.js — Special Prize "Winner Information Panel" (Canvas-এ আঁকা)
   - ডিজাইন: Royal Navy, Metallic Gold, Pearl White, Deep Red
   - লেখা যতটা সম্ভব বড়; জায়গা কম হলে লেখা নিজে ছোট হয় (কখনো ওপর-নিচ চাপে না)
   - Panel-এর মাপ: ক্যানভাসের ডান দিকের (W - halfW) × H অংশ
   ===================================================================== */
(function () {
  "use strict";
  const GLC = (window.GLC = window.GLC || {});
  const U = GLC.Utils;

  const DISPLAY = "'GLC Display','GLC Bengali','Arial Narrow',Arial,sans-serif";
  const BENGALI = "'GLC Bengali','Nirmala UI','Vrinda','Noto Sans Bengali',Arial,sans-serif";

  const C = {
    navy: "#0b2257", navy2: "#17409a", ink: "#0f1c4f",
    gold: "#c99a35", goldL: "#f6dc8a", goldD: "#8a5d10", goldMid: "#e3b948",
    red: "#b0122f", redD: "#7d0b21", redL: "#d9304f",
    cream: "#fffaf0", cream2: "#fff1cf", white: "#ffffff"
  };

  /* ---------------- ফন্ট লোড (Bengali + Condensed Latin) ---------------- */
  let fontPromise = null;
  function loadFonts() {
    if (fontPromise) return fontPromise;
    fontPromise = (async () => {
      if (!window.FontFace || !document.fonts) return { ok: false, failed: ["FontFace API"] };
      const defs = [
        ["GLC Display", "fonts/barlow-condensed-latin-700-normal.woff2", "700"],
        ["GLC Display", "fonts/barlow-condensed-latin-800-normal.woff2", "800"],
        ["GLC Bengali", "fonts/noto-sans-bengali-bengali-700-normal.woff2", "700"],
        ["GLC Bengali", "fonts/noto-sans-bengali-bengali-800-normal.woff2", "800"]
      ];
      const failed = [];
      await Promise.all(defs.map(async ([family, url, weight]) => {
        try {
          const f = new FontFace(family, "url(" + url + ")", { weight });
          await f.load();
          document.fonts.add(f);
        } catch (e) {
          failed.push(url);
        }
      }));
      return { ok: failed.length === 0, failed };
    })();
    return fontPromise;
  }

  /* ---------------- ছোট আঁকার সাহায্যকারী ---------------- */
  function lg(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([p, col]) => g.addColorStop(p, col));
    return g;
  }
  function fillRR(ctx, x, y, w, h, r, fill) {
    U.roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function strokeRR(ctx, x, y, w, h, r, color, lw) {
    U.roundRectPath(ctx, x, y, w, h, r);
    ctx.lineWidth = lw;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function shadowOn(ctx, blur, alpha, dy) {
    ctx.shadowColor = "rgba(60,35,5," + alpha + ")";
    ctx.shadowBlur = blur;
    ctx.shadowOffsetY = dy;
  }
  function shadowOff(ctx) {
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }
  function star(ctx, x, y, r, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      const rr = k % 2 ? r * 0.45 : r;
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = fill || C.goldMid;
    ctx.fill();
    ctx.restore();
  }
  function crown(ctx, cx, cy, s) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    shadowOn(ctx, 8, 0.25, 3);
    ctx.beginPath();
    ctx.moveTo(-65, 20); ctx.lineTo(-72, -27); ctx.lineTo(-35, -4); ctx.lineTo(-20, -47);
    ctx.lineTo(0, -10); ctx.lineTo(22, -49); ctx.lineTo(38, -4); ctx.lineTo(72, -28);
    ctx.lineTo(62, 20); ctx.closePath();
    ctx.fillStyle = lg(ctx, -70, -45, 70, 40, [[0, "#fff2a5"], [0.35, "#f4c64e"], [0.7, "#d28b16"], [1, "#fff0a0"]]);
    ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = C.goldD; ctx.stroke();
    shadowOff(ctx);
    ctx.fillStyle = C.red;
    [[-69, -28], [-20, -49], [22, -51], [72, -29]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = lg(ctx, -65, 14, 65, 38, [[0, "#b77a13"], [0.5, "#ffe99a"], [1, "#a9650c"]]);
    ctx.fillRect(-62, 15, 124, 18);
    ctx.restore();
  }

  /** লেখা: বড় থেকে শুরু করে জায়গায় আঁটে এমন মাপ বেছে নেয়; লেখার তালিকা metrics-এ রাখে */
  function text(ctx, str, cx, cy, o, metrics) {
    const family = o.bengali ? BENGALI : DISPLAY;
    const weight = o.weight || "800";
    const minSize = o.minSize || 16;
    ctx.font = weight + " " + o.maxSize + "px " + family;
    const w0 = ctx.measureText(str).width;
    let size = o.maxSize;
    if (w0 > o.maxW) size = Math.max(minSize, Math.floor((o.maxSize * o.maxW) / w0));
    ctx.font = weight + " " + size + "px " + family;
    const w1 = ctx.measureText(str).width;
    const sx = w1 > o.maxW ? o.maxW / w1 : 1; // শেষ ভরসা: আড়াআড়ি সংকোচন
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, 1);
    ctx.textAlign = "center";
    let by = 0;
    if (o.bengali) ctx.textBaseline = "middle";
    else {
      ctx.textBaseline = "alphabetic";
      const m = ctx.measureText("H");
      by = (m.actualBoundingBoxAscent || size * 0.7) / 2;
    }
    if (o.strokeColor) {
      ctx.lineJoin = "round";
      ctx.lineWidth = o.strokeW || 5;
      ctx.strokeStyle = o.strokeColor;
      ctx.strokeText(str, 0, by);
    }
    ctx.fillStyle = o.fill;
    ctx.fillText(str, 0, by);
    ctx.restore();
    if (metrics) metrics.push({ role: o.role || "text", text: str, size, width: w1 * sx, maxW: o.maxW });
    return size;
  }

  function goldBorderBox(ctx, x, y, w, h, r, fill, lw) {
    fillRR(ctx, x, y, w, h, r, fill);
    strokeRR(ctx, x, y, w, h, r, lg(ctx, x, y, x + w, y + h, [[0, C.goldL], [0.5, C.gold], [1, C.goldD]]), lw || 5);
  }

  /* ---------------- Card-এর অংশ ---------------- */
  function namePlaque(ctx, x, y, w, h, nameStr, semStr, nameMax, semMax, m) {
    shadowOn(ctx, 8, 0.25, 3);
    fillRR(ctx, x, y, w, h, 16, lg(ctx, x, y, x, y + h, [[0, "#1d4aa8"], [0.5, C.navy], [1, "#081a43"]]));
    shadowOff(ctx);
    strokeRR(ctx, x, y, w, h, 16, lg(ctx, x, y, x + w, y + h, [[0, C.goldL], [1, C.goldD]]), 4);
    const nameH = h * 0.56;
    text(ctx, nameStr, x + w / 2, y + nameH / 2 + h * 0.04, { maxSize: nameMax, maxW: w - 30, minSize: 24, fill: C.goldL, role: "prizeName" }, m);
    const pw = w - 28, ph = h * 0.32, px = x + 14, py = y + h - ph - 14;
    fillRR(ctx, px, py, pw, ph, ph / 2, lg(ctx, px, py, px, py + ph, [[0, C.redL], [1, C.redD]]));
    strokeRR(ctx, px, py, pw, ph, ph / 2, C.goldL, 3);
    text(ctx, semStr, px + pw / 2, py + ph / 2, { maxSize: semMax, maxW: pw - 24, minSize: 20, fill: C.white, role: "sem" }, m);
  }

  function amountText(ctx, amount, cx, cy, maxSize, maxW, m) {
    return text(ctx, amount, cx, cy, {
      maxSize, maxW, minSize: 30, fill: C.ink, strokeColor: "#f1d58a", strokeW: Math.max(4, maxSize * 0.05), role: "amount"
    }, m);
  }

  function cardBase(ctx, x, y, w, h) {
    shadowOn(ctx, 12, 0.2, 4);
    fillRR(ctx, x, y, w, h, 24, lg(ctx, x, y, x, y + h, [[0, "#ffffff"], [1, C.cream2]]));
    shadowOff(ctx);
    strokeRR(ctx, x, y, w, h, 24, lg(ctx, x, y, x + w, y + h, [[0, C.goldL], [0.5, C.gold], [1, C.goldD]]), 6);
    strokeRR(ctx, x + 10, y + 10, w - 20, h - 20, 17, "#efd58f", 2);
  }

  /* ১ Prize: বড় "Hero" ডিজাইন */
  function heroCard(ctx, x, y, w, h, p, m) {
    cardBase(ctx, x, y, w, h);
    const cx = x + w / 2;
    // সোনালি Sunburst (হালকা)
    ctx.save();
    const rg = ctx.createRadialGradient(cx, y + h * 0.5, 10, cx, y + h * 0.5, w * 0.5);
    rg.addColorStop(0, "rgba(255,214,90,.30)"); rg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = rg; ctx.fillRect(x + 14, y + 14, w - 28, h - 28);
    ctx.restore();

    crown(ctx, cx, y + 50, 1.1);
    // লাল Ribbon
    const rw = 720, rh = 76, rx = cx - rw / 2, ry = y + 84;
    ctx.fillStyle = C.redD;
    ctx.beginPath(); ctx.moveTo(rx + 20, ry + 16); ctx.lineTo(rx - 44, ry + 46); ctx.lineTo(rx + 14, ry + rh + 8); ctx.lineTo(rx + 44, ry + rh - 14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(rx + rw - 20, ry + 16); ctx.lineTo(rx + rw + 44, ry + 46); ctx.lineTo(rx + rw - 14, ry + rh + 8); ctx.lineTo(rx + rw - 44, ry + rh - 14); ctx.closePath(); ctx.fill();
    shadowOn(ctx, 8, 0.22, 3);
    fillRR(ctx, rx, ry, rw, rh, 16, lg(ctx, rx, ry, rx, ry + rh, [[0, C.redL], [0.5, C.red], [1, C.redD]]));
    shadowOff(ctx);
    strokeRR(ctx, rx, ry, rw, rh, 16, C.goldL, 4);
    text(ctx, "CONGRATULATIONS!", cx, ry + rh / 2, { maxSize: 66, maxW: rw - 60, fill: "#fffdf2", role: "ribbon" }, m);

    // Prize name
    const nw = 520, nh = 74, ny = y + 186;
    fillRR(ctx, cx - nw / 2, ny, nw, nh, 16, lg(ctx, 0, ny, 0, ny + nh, [[0, "#1d4aa8"], [0.5, C.navy], [1, "#081a43"]]));
    strokeRR(ctx, cx - nw / 2, ny, nw, nh, 16, C.goldL, 4);
    text(ctx, p.name.toUpperCase(), cx, ny + nh / 2, { maxSize: 64, maxW: nw - 40, fill: C.goldL, role: "prizeName" }, m);

    // Amount
    const aw = 960, ah = 160, ay = y + 276;
    goldBorderBox(ctx, cx - aw / 2, ay, aw, ah, 24, lg(ctx, 0, ay, 0, ay + ah, [[0, "#fffef6"], [0.5, "#ffffff"], [1, "#ffeab0"]]), 5);
    amountText(ctx, "₹" + U.formatINR(p.total), cx, ay + ah / 2, 150, aw - 60, m);
    star(ctx, x + 70, ay + ah / 2, 22); star(ctx, x + w - 70, ay + ah / 2, 22);

    // Ticket + Sem
    const ty = y + 452, th = 140;
    const tw = 620, tx = cx - 520 + 0;
    goldBorderBox(ctx, tx, ty, tw, th, 22, lg(ctx, 0, ty, 0, ty + th, [[0, "#fffef8"], [1, "#fff0d0"]]), 6);
    text(ctx, "WINNING TICKET", tx + tw / 2, ty + 32, { maxSize: 32, maxW: tw - 60, minSize: 22, fill: C.navy, role: "label" }, m);
    text(ctx, p.ticket, tx + tw / 2, ty + th * 0.64, { maxSize: 108, maxW: tw - 60, fill: C.red, role: "ticket" }, m);

    const sx = tx + tw + 30, sw = cx + 520 - sx;
    fillRR(ctx, sx, ty, sw, th, 22, lg(ctx, 0, ty, 0, ty + th, [[0, C.redL], [0.5, C.red], [1, C.redD]]));
    strokeRR(ctx, sx, ty, sw, th, 22, C.goldL, 5);
    text(ctx, "TICKET SEM", sx + sw / 2, ty + 32, { maxSize: 32, maxW: sw - 40, minSize: 22, fill: C.goldL, role: "label" }, m);
    text(ctx, p.sem + " SEM", sx + sw / 2, ty + th * 0.64, { maxSize: 78, maxW: sw - 40, fill: C.white, role: "sem" }, m);
  }

  /* ২ Prize: দুই সারিযুক্ত Card (নাম/Sem বাঁয়ে, টাকা ওপরে, Ticket নিচে) */
  function stackCard(ctx, x, y, w, h, p, m) {
    cardBase(ctx, x, y, w, h);
    const pad = 18;
    const px = x + pad, py = y + pad, pw = 250, ph = h - 2 * pad;
    namePlaque(ctx, px, py, pw, ph, p.name.toUpperCase(), p.sem + " SEM", 78, 54, m);

    const rx = px + pw + 22, rw = x + w - pad - rx;
    const rh = Math.round(ph * 0.52);
    amountText(ctx, "₹" + U.formatINR(p.total), rx + rw / 2, py + rh / 2, 150, rw - 16, m);

    const ty = py + rh + 8, th = py + ph - ty;
    goldBorderBox(ctx, rx, ty, rw, th, 18, lg(ctx, 0, ty, 0, ty + th, [[0, "#fffef8"], [1, "#fff0d0"]]), 5);
    text(ctx, "WINNING", rx + 125, ty + th * 0.34, { maxSize: 34, maxW: 200, minSize: 20, fill: C.navy, role: "label" }, m);
    text(ctx, "TICKET", rx + 125, ty + th * 0.70, { maxSize: 34, maxW: 200, minSize: 20, fill: C.navy, role: "label" }, m);
    ctx.fillStyle = C.gold; ctx.fillRect(rx + 250, ty + 16, 3, th - 32);
    text(ctx, p.ticket, rx + 252 + (rw - 252) / 2, ty + th * 0.55, { maxSize: 104, maxW: rw - 252 - 30, fill: C.red, role: "ticket" }, m);
  }

  /* ৩ Prize: ছোট সারির Card (নাম+Sem | টাকা | Ticket) */
  function rowCard(ctx, x, y, w, h, p, m) {
    cardBase(ctx, x, y, w, h);
    const pad = 14;
    const px = x + pad, py = y + pad, pw = 224, ph = h - 2 * pad;
    namePlaque(ctx, px, py, pw, ph, p.name.toUpperCase(), p.sem + " SEM", 62, 40, m);

    const tw = 300, tx = x + w - pad - tw;
    goldBorderBox(ctx, tx, py, tw, ph, 18, lg(ctx, 0, py, 0, py + ph, [[0, "#fffef8"], [1, "#fff0d0"]]), 5);
    text(ctx, "WINNING TICKET", tx + tw / 2, py + 27, { maxSize: 28, maxW: tw - 30, minSize: 20, fill: C.navy, role: "label" }, m);
    text(ctx, p.ticket, tx + tw / 2, py + ph * 0.64, { maxSize: 100, maxW: tw - 34, fill: C.red, role: "ticket" }, m);

    const ax1 = px + pw + 20, ax2 = tx - 20;
    amountText(ctx, "₹" + U.formatINR(p.total), (ax1 + ax2) / 2, y + h / 2, 130, ax2 - ax1, m);
  }

  /**
   * Winner Panel আঁকে।
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number,w:number,h:number}} rect
   * @param {Array<{name:string,ticket:string,sem:number,total:number}>} prizes (১–৩টি)
   * @returns {{metrics:Array}} পরীক্ষার জন্য লেখার মাপের তালিকা
   */
  function draw(ctx, rect, prizes) {
    const n = prizes.length;
    if (n < 1 || n > 3) throw new Error("Winner Panel: ১ থেকে ৩টি Prize দরকার।");
    const metrics = [];
    const W = rect.w, H = rect.h;
    ctx.save();
    ctx.beginPath(); ctx.rect(rect.x, rect.y, W, H); ctx.clip();
    ctx.translate(rect.x, rect.y);

    // ব্যাকগ্রাউন্ড ও Border
    ctx.fillStyle = lg(ctx, 0, 0, 0, H, [[0, "#fffdf6"], [1, "#fff1d2"]]);
    ctx.fillRect(0, 0, W, H);
    strokeRR(ctx, 9, 9, W - 18, H - 18, 28, lg(ctx, 0, 0, W, H, [[0, C.goldL], [0.5, C.gold], [1, C.goldD]]), 11);
    strokeRR(ctx, 26, 26, W - 52, H - 52, 20, C.red, 3);

    // Header (Navy) — বাংলা শিরোনাম
    const hx = 46, hy = 46, hw = W - 92, hh = 172;
    shadowOn(ctx, 10, 0.25, 4);
    fillRR(ctx, hx, hy, hw, hh, 22, lg(ctx, hx, hy, hx, hy + hh, [[0, "#1d4aa8"], [0.55, C.navy], [1, "#071634"]]));
    shadowOff(ctx);
    strokeRR(ctx, hx, hy, hw, hh, 22, lg(ctx, hx, hy, hx + hw, hy + hh, [[0, C.goldL], [1, C.goldD]]), 5);
    text(ctx, "আজকে আমাদের", W / 2, hy + 58, { bengali: true, maxSize: 70, maxW: hw - 220, minSize: 30, fill: "#ffe48f", role: "heading1" }, metrics);
    text(ctx, "Counter এ উঠল", W / 2, hy + 132, { bengali: true, maxSize: 54, maxW: hw - 220, minSize: 26, fill: C.white, role: "heading2" }, metrics);
    star(ctx, hx + 70, hy + hh / 2, 26); star(ctx, hx + hw - 70, hy + hh / 2, 26);

    // Cards
    const top = hy + hh + 18, bottom = H - 46, gap = 18;
    const avail = bottom - top;
    const ch = Math.floor((avail - gap * (n - 1)) / n);
    const cx = 46, cw = W - 92;
    prizes.forEach((p, i) => {
      const cy = top + i * (ch + gap);
      if (n === 1) heroCard(ctx, cx, cy, cw, ch, p, metrics);
      else if (n === 2) stackCard(ctx, cx, cy, cw, ch, p, metrics);
      else rowCard(ctx, cx, cy, cw, ch, p, metrics);
    });
    ctx.restore();
    return { metrics, cardHeight: ch };
  }

  GLC.Panel = { draw, loadFonts };
})();
