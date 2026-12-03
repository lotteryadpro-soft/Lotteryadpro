/* =====================================================================
   app.js — সবকিছু জুড়ে দেওয়া ও সঠিক ক্রমে চালু করা (Initialization)
   - প্রতিটি Event Listener শুধু একবার বসে (init() একবারই চলে)
   - কোনো ত্রুটি চুপচাপ গিলে ফেলা হয় না: Banner / Status-এ দেখানো হয়
   ===================================================================== */
(function () {
  "use strict";
  const GLC = (window.GLC = window.GLC || {});
  const U = GLC.Utils;
  const $ = U.$;
  const CFG = GLC.CONFIG;

  const state = {
    initialized: false,
    mode: "normal",
    pdf: null,                // { file, bytes, pageCount, width, height, rotate, pdfjsDoc }
    ads: { full: null, half: null },
    area: Object.assign({}, CFG.defaultArea),
    tool: CFG.defaultTool,
    detected: null,
    busy: false,
    outUrl: null,
    tokens: { pdf: 0, full: 0, half: 0 }
  };

  /* ---------------- বার্তা ---------------- */
  function showError(msg) {
    const b = $("errorBanner");
    b.textContent = msg;
    b.classList.remove("hidden");
  }
  function showWarn(msg) {
    const b = $("warnBanner");
    b.textContent = msg;
    b.classList.remove("hidden");
  }
  function setMsg(id, msg, kind) {
    const n = $(id);
    n.textContent = msg || "";
    n.classList.remove("ok", "bad");
    if (kind) n.classList.add(kind);
  }
  function setInfo(id, msg, level) {
    const n = $(id);
    n.textContent = msg || "";
    n.classList.remove("ok", "warn", "error", "hidden");
    if (!msg) n.classList.add("hidden");
    else if (level) n.classList.add(level);
  }
  const status = (m, k) => setMsg("workStatus", m, k);

  /* ---------------- Activation ---------------- */
  function showApp() {
    $("activationScreen").classList.add("hidden");
    $("app").classList.remove("hidden");
    $("topRight").classList.remove("hidden");
    $("deviceInfo").textContent = GLC.Activation.describe();
    refreshProfileUI(!GLC.Profile.isComplete());
  }
  function showActivation() {
    $("app").classList.add("hidden");
    $("topRight").classList.add("hidden");
    $("activationScreen").classList.remove("hidden");
    if (!GLC.Activation.storageOk()) {
      setMsg("activationMsg", "⚠ এই Browser-এ Local Storage বন্ধ (Private/Incognito Window?)। সাধারণ Chrome Window-তে খুলুন।", "bad");
    }
  }
  function onActivate() {
    const res = GLC.Activation.activate($("activationInput").value);
    setMsg("activationMsg", res.message, res.ok ? "ok" : "bad");
    if (res.ok) {
      $("activationInput").value = "";
      showApp();
    }
  }
  function onDeactivate() {
    if (!window.confirm("এই Browser-এর Activation বন্ধ করবেন? আবার Key লাগবে।\nDeactivate this browser?")) return;
    GLC.Activation.deactivate();
    setMsg("activationMsg", "এই Browser Deactivate করা হয়েছে।", "ok");
    showActivation();
  }

  /* ---------------- Account details (কাউন্টারের প্রোফাইল) ---------------- */
  const PF_FIELDS = ["Main", "Sub", "Emblem", "Whatsapp", "Contact", "Address"];
  function pfInput(f) { return $("pf" + f); }
  function pfFill(p) {
    const v = p || {};
    pfInput("Main").value = v.main || "";
    pfInput("Sub").value = v.sub || "";
    pfInput("Emblem").value = v.emblem || "";
    pfInput("Whatsapp").value = v.whatsapp || "";
    pfInput("Contact").value = v.contact || "";
    pfInput("Address").value = v.address || "";
    $("pfEmblem").dataset.touched = v.emblem ? "1" : "";
  }
  function pfShowErrors(errors) {
    PF_FIELDS.forEach((f) => {
      const key = f.toLowerCase();
      $("pf" + f + "Err").textContent = errors && errors[key] ? errors[key] : "";
      pfInput(f).classList.toggle("invalid", !!(errors && errors[key]));
    });
  }
  function pfFmtPhone(d) { return d ? d.slice(0, 5) + " " + d.slice(5) : "—"; }

  /** প্রোফাইল অনুযায়ী পুরো পেজ সাজায়। editing=true হলে ফর্ম খোলা থাকে। */
  function refreshProfileUI(editing) {
    const p = GLC.Profile.get();
    const complete = !!p;
    $("profileGate").classList.toggle("hidden", complete);
    $("workArea").classList.toggle("hidden", !complete);
    const showForm = !!editing || !complete;
    $("accountForm").classList.toggle("hidden", !showForm);
    $("accountView").classList.toggle("hidden", showForm || !complete);
    $("pfEdit").classList.toggle("hidden", showForm || !complete);
    $("pfCancel").classList.toggle("hidden", !complete);
    if (complete) {
      $("viewEmblem").textContent = p.emblem;
      $("viewName").textContent = p.main;
      $("viewSub").textContent = p.sub || "";
      $("viewWhatsapp").textContent = pfFmtPhone(p.whatsapp);
      $("viewContact").textContent = pfFmtPhone(p.contact);
      $("viewAddress").textContent = p.address;
      const base = GLC.Profile.forPrompt(p).fileBase;
      document.querySelectorAll("[data-adfile]").forEach((n) => { n.textContent = base + "_" + n.getAttribute("data-adfile"); });
    } else {
    }
    if (showForm) { pfFill(p); pfShowErrors(null); setMsg("pfMsg", ""); }
    numberSteps();
  }
  function onProfileSubmit(e) {
    e.preventDefault();
    const res = GLC.Profile.save({
      main: $("pfMain").value, sub: $("pfSub").value, emblem: $("pfEmblem").value,
      whatsapp: $("pfWhatsapp").value, contact: $("pfContact").value, address: $("pfAddress").value
    });
    pfShowErrors(res.errors);
    if (!res.ok) {
      setMsg("pfMsg", "⚠ লাল চিহ্নিত ঘরগুলো ঠিক করুন।", "bad");
      const first = PF_FIELDS.find((f) => res.errors[f.toLowerCase()]);
      if (first) pfInput(first).focus();
      return;
    }
    refreshProfileUI(false);
    updateMode(); // নতুন তথ্য দিয়ে Prompt আবার তৈরি
    if (!res.stored) showWarn("এই Browser-এ তথ্য স্থায়ীভাবে সংরক্ষণ করা যায়নি (Private Window?)। পেজ বন্ধ করলে আবার দিতে হবে।");
  }
  function onProfileMainInput() {
    const em = $("pfEmblem");
    if (!em.dataset.touched) em.value = GLC.Profile.initials($("pfMain").value);
  }

  /* ---------------- Mode ও Prompt ---------------- */
  function numberSteps() {
    let n = 0;
    document.querySelectorAll("#workArea > section.card").forEach((sec) => {
      if (sec.classList.contains("hidden")) return;
      const s = sec.querySelector(".step");
      if (s) s.textContent = String(++n);
    });
  }

  function currentMode() {
    const r = document.querySelector('input[name="mode"]:checked');
    return r && r.value === "special" ? "special" : "normal";
  }

  function currentPrompt() {
    return GLC.Prompts.getPrompt(state.mode, state.tool);
  }

  function currentTool() {
    const r = document.querySelector('input[name="tool"]:checked');
    return r && r.value === "chatgpt" ? "chatgpt" : "gemini";
  }
  function updateTool() {
    state.tool = currentTool();
    try { localStorage.setItem(CFG.toolStorageKey, state.tool); } catch (e) { /* ignore */ }
    const t = CFG.tools[state.tool];
    $("openTool").textContent = "Copy Prompt & Open " + t.label;
    $("geminiTip").classList.toggle("hidden", state.tool !== "gemini");
    updateMode();
  }

  function updateMode() {
    state.mode = currentMode();
    const special = state.mode === "special";
    $("fullAdBox").classList.toggle("hidden", special);
    $("halfAdBox").classList.toggle("hidden", !special);
    $("step5").classList.toggle("hidden", !special);
    if (!GLC.Profile.isComplete()) {
      $("promptText").value = "";
    } else {
      try {
        $("promptText").value = currentPrompt();
      } catch (e) {
        $("promptText").value = "";
        showError("Prompt তৈরিতে ত্রুটি: " + e.message);
      }
    }
    const c = CFG.canvas;
    $("promptHelp").textContent = special
      ? "Special Prize Mode নির্বাচিত: " + c.halfW + " × " + c.halfH + " pixels Half Width Advertisement Prompt দেখানো হচ্ছে।"
      : "Normal Mode নির্বাচিত: " + c.fullW + " × " + c.fullH + " pixels Full Size Advertisement Prompt দেখানো হচ্ছে।";
    setMsg("copyMsg", "");
    numberSteps();
  }

  /* ---------------- Clipboard ---------------- */
  function selectPrompt() {
    const ta = $("promptText");
    ta.focus();
    ta.select();
    try { ta.setSelectionRange(0, ta.value.length); } catch (e) { /* ignore */ }
  }
  function legacyCopy() {
    selectPrompt();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    return ok;
  }
  function modernCopy(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true, () => false);
    }
    return Promise.resolve(false);
  }
  function finishCopy(ok, okMsg, failMsg) {
    if (ok) {
      window.getSelection && window.getSelection().removeAllRanges();
      $("promptText").blur();
      setMsg("copyMsg", okMsg, "ok");
    } else {
      selectPrompt(); // সম্পূর্ণ Prompt Select রাখা হলো — Ctrl+C
      setMsg("copyMsg", failMsg, "bad");
    }
  }

  async function onCopyPrompt() {
    let text;
    try { text = currentPrompt(); } catch (e) { showError(e.message); return; }
    $("promptText").value = text;
    const legacy = legacyCopy();
    const modern = await modernCopy(text);
    finishCopy(legacy || modern,
      "✓ সম্পূর্ণ Prompt Copy হয়েছে। এখন যেখানে দরকার Paste করুন (Ctrl + V)।",
      "Copy করা যায়নি, তাই সম্পূর্ণ Prompt Select করা হয়েছে। এখন Ctrl + C চাপুন।");
  }

  async function onOpenTool() {
    let text;
    try { text = currentPrompt(); } catch (e) { showError(e.message); return; }
    $("promptText").value = text;
    const tool = CFG.tools[state.tool];
    // ১) Click-এর ভেতরেই (কোনো await-এর আগে) Copy শুরু ও Tab খোলা — Popup Block এড়াতে
    const legacy = legacyCopy();
    const pending = modernCopy(text);
    const win = window.open(tool.url, "_blank");
    if (win) { try { win.opener = null; } catch (e) { /* ignore */ } }
    const modern = await pending;
    const ok = legacy || modern;
    const host = tool.url.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (win) {
      finishCopy(ok,
        "✓ Prompt Copy হয়েছে এবং " + tool.label + " নতুন Tab-এ খোলা হয়েছে। " + tool.label + "-এ Ctrl + V চাপুন।",
        tool.label + " খোলা হয়েছে, কিন্তু Copy হয়নি। এই পেজে ফিরে Ctrl + C চাপুন (Prompt Select করা আছে), তারপর " + tool.label + "-এ Ctrl + V করুন।");
    } else {
      finishCopy(ok,
        "✓ Prompt Copy হয়েছে। Browser Popup আটকেছে — নতুন Tab-এ " + host + " খুলে Ctrl + V চাপুন।",
        "Popup ও Copy দুটোই আটকেছে। Prompt Select করা আছে — Ctrl + C চাপুন, তারপর " + host + " খুলে Ctrl + V করুন।");
    }
  }

  /* ---------------- Replacement Area ---------------- */
  function readAreaInputs() {
    const num = (id) => {
      const v = $(id).value.trim();
      return v === "" ? NaN : Number(v);
    };
    return { left: num("xPos"), top: num("yPos"), width: num("wPos"), height: num("hPos") };
  }
  function writeAreaInputs(a) {
    $("xPos").value = String(+a.left.toFixed(4));
    $("yPos").value = String(+a.top.toFixed(4));
    $("wPos").value = String(+a.width.toFixed(4));
    $("hPos").value = String(+a.height.toFixed(4));
  }
  function loadSavedArea() {
    try {
      const raw = JSON.parse(localStorage.getItem(CFG.areaStorageKey) || "null");
      if (raw && !GLC.Pdf.validateArea(raw)) return { left: raw.left, top: raw.top, width: raw.width, height: raw.height };
    } catch (e) { /* ignore: ডিফল্ট ব্যবহার */ }
    return null;
  }
  function placeOverlay() {
    const a = state.area;
    const o = $("areaOverlay");
    if (GLC.Pdf.validateArea(a)) { o.style.display = "none"; return; }
    o.style.display = "";
    o.style.left = a.left + "%";
    o.style.top = a.top + "%";
    o.style.width = a.width + "%";
    o.style.height = a.height + "%";
  }
  function onAreaInput() {
    const a = readAreaInputs();
    const err = GLC.Pdf.validateArea(a);
    if (err) {
      setMsg("areaMsg", err, "bad");
      return;
    }
    state.area = a;
    setMsg("areaMsg", "");
    placeOverlay();
  }
  function onSaveArea() {
    const a = readAreaInputs();
    const err = GLC.Pdf.validateArea(a);
    if (err) { setMsg("areaMsg", err, "bad"); return; }
    try {
      localStorage.setItem(CFG.areaStorageKey, JSON.stringify(a));
      state.area = a;
      setMsg("areaMsg", "✓ সেটিং সংরক্ষিত হয়েছে। পরের বার এই মান আপনা-আপনি আসবে।", "ok");
    } catch (e) {
      setMsg("areaMsg", "সংরক্ষণ করা যায়নি: " + e.message, "bad");
    }
  }
  function onResetArea() {
    try { localStorage.removeItem(CFG.areaStorageKey); } catch (e) { /* ignore */ }
    state.area = Object.assign({}, CFG.defaultArea);
    writeAreaInputs(state.area);
    placeOverlay();
    setMsg("areaMsg", "ডিফল্ট (মাপা) মান ফিরিয়ে আনা হয়েছে।", "ok");
  }

  function describeArea(a) {
    return "Left " + a.left.toFixed(2) + "%, Top " + a.top.toFixed(2) + "%, Width " + a.width.toFixed(2) + "%, Height " + a.height.toFixed(2) + "%";
  }

  /** PDF-এর পৃষ্ঠা মেপে Ad-এর জায়গা বের করে ঘরগুলোতে বসায়। */
  async function runDetect(userInitiated) {
    if (!state.pdf) { setMsg("detectMsg", "আগে PDF Upload করুন।", "bad"); return; }
    const pn = selectedPageNumber();
    if (!Number.isFinite(pn)) return;
    const token = state.tokens.pdf;
    setMsg("detectMsg", "পৃষ্ঠা মেপে Ad-এর জায়গা বের করা হচ্ছে…");
    let res;
    try {
      res = await GLC.Detect.detectPage(state.pdf.pdfjsDoc, pn, CFG.defaultArea);
    } catch (e) {
      res = { ok: false, confidence: "low", area: null, notes: ["মাপার সময় ত্রুটি: " + e.message] };
    }
    if (token !== state.tokens.pdf) return;
    state.detected = res;
    if (res.ok && res.confidence !== "low") {
      state.area = res.area;
      writeAreaInputs(res.area);
      placeOverlay();
      const lvl = res.confidence === "high" ? "ok" : "bad";
      setMsg("detectMsg", (res.confidence === "high" ? "✓ Ad-এর জায়গা নিজে মাপা হয়েছে: " : "⚠ Ad-এর জায়গা আনুমানিক মাপা হয়েছে: ") +
        describeArea(res.area) + (res.notes.length ? "\n" + res.notes.join("\n") : "") +
        "\nনিচের ছবিতে লাল-ঘেরা জায়গাটি পুরোনো Ad-এর সাথে মিলছে কি না একবার দেখে নিন।", lvl);
    } else {
      // ফল-ব্যাক: সংরক্ষিত বা ডিফল্ট মান থাকবে
      writeAreaInputs(state.area);
      placeOverlay();
      setMsg("detectMsg", "⚠ এই PDF-এ Ad-এর জায়গা নিজে মাপা যায়নি (" + (res.notes[0] || "অজানা কারণ") + ")। আপাতত আগের/ডিফল্ট মান বসানো আছে — নিচের ছবি দেখে মান ঠিক করুন।", "bad");
    }
    $("detectMsg").style.whiteSpace = "pre-wrap";
  }

  function selectedPageNumber() {
    if (!state.pdf) return 1;
    const v = Number($("pageNo").value);
    if (!Number.isInteger(v) || v < 1 || v > state.pdf.pageCount) return NaN;
    return v;
  }

  async function renderAreaPreview() {
    if (!state.pdf) { $("areaWrap").classList.add("hidden"); return; }
    const pn = selectedPageNumber();
    if (!Number.isFinite(pn)) return;
    const cv = $("areaCanvas");
    await GLC.Pdf.renderPage(state.pdf.pdfjsDoc, pn, 900, cv);
    $("areaWrap").classList.remove("hidden");
    placeOverlay();
  }

  /* ---------------- PDF Upload ---------------- */
  async function onPdfChange(e) {
    const file = e.target.files && e.target.files[0];
    const token = ++state.tokens.pdf;
    state.pdf = null;
    $("pageRow").classList.add("hidden");
    $("areaWrap").classList.add("hidden");
    $("beforeAfter").classList.add("hidden");
    if (!file) { setInfo("pdfInfo", ""); return; }
    setInfo("pdfInfo", "PDF পড়া হচ্ছে…");
    try {
      const info = await GLC.Pdf.load(file);
      if (token !== state.tokens.pdf) return; // নতুন ফাইল বাছা হয়েছে
      state.pdf = Object.assign({ file }, info);
      const exp = CFG.expectedPage;
      const sizeOk = Math.abs(info.width - exp.width) < 3 && Math.abs(info.height - exp.height) < 3;
      const mm = (pt) => Math.round((pt / 72) * 25.4);
      let msg = "✓ " + file.name + " • " + U.humanSize(file.size) + " • " + info.pageCount + " পৃষ্ঠা • পৃষ্ঠার মাপ " +
        mm(info.width) + " × " + mm(info.height) + " mm";
      let level = "ok";
      if (!sizeOk) {
        level = "warn";
        msg += "\n⚠ পৃষ্ঠার মাপ A4 (210 × 297 mm) নয়। Replacement Area A4 অনুযায়ী মাপা; নিচের Preview দেখে Area ঠিক করুন।";
      }
      if (info.rotate) {
        level = "warn";
        msg += "\n⚠ পৃষ্ঠাটি Rotate করা (" + info.rotate + "°); Area ঠিকমতো না-ও বসতে পারে।";
      }
      setInfo("pdfInfo", msg, level);
      $("pdfInfo").style.whiteSpace = "pre-wrap";
      if (info.pageCount > 1) {
        const p = $("pageNo");
        p.max = String(info.pageCount);
        p.value = "1";
        $("pageRow").classList.remove("hidden");
      }
      await renderAreaPreview();
      if ($("autoDetect").checked) await runDetect(false);
      else setMsg("detectMsg", "Auto-detect বন্ধ; নিচের সংরক্ষিত/ডিফল্ট মান ব্যবহার হচ্ছে।");
    } catch (err) {
      if (token !== state.tokens.pdf) return;
      state.pdf = null;
      setInfo("pdfInfo", "✗ " + err.message, "error");
    }
  }

  /* ---------------- Ad Upload ---------------- */
  async function onAdChange(kind, e) {
    const file = e.target.files && e.target.files[0];
    const token = ++state.tokens[kind];
    GLC.Ads.release(state.ads[kind]);
    state.ads[kind] = null;
    const infoId = kind === "full" ? "fullAdInfo" : "halfAdInfo";
    if (!file) { setInfo(infoId, ""); return; }
    setInfo(infoId, "ছবি পরীক্ষা করা হচ্ছে…");
    const res = await GLC.Ads.inspect(file, kind);
    if (token !== state.tokens[kind]) { GLC.Ads.release(res.entry); return; }
    if (res.ok) state.ads[kind] = res.entry;
    setInfo(infoId, res.message, res.level);
  }

  /* ---------------- Composite (চূড়ান্ত ২৩৩৯×৮৭২) ---------------- */
  async function buildComposite() {
    await GLC.Panel.loadFonts();
    const c = CFG.canvas;
    const special = state.mode === "special";
    const problems = [];
    let ad = null, prizeRes = null;

    if (special) {
      ad = state.ads.half;
      if (!ad) problems.push("Half-width Advertisement Image Upload করুন (" + c.halfW + " × " + c.halfH + ").");
      prizeRes = GLC.Prizes.collect();
      if (!prizeRes.ok) problems.push("Special Prize তথ্য সম্পূর্ণ করুন:\n  • " + prizeRes.errors.join("\n  • "));
    } else {
      ad = state.ads.full;
      if (!ad) problems.push("Full-size Advertisement Image Upload করুন (" + c.fullW + " × " + c.fullH + ").");
    }
    if (problems.length) throw new Error(problems.join("\n"));

    const canvas = document.createElement("canvas");
    canvas.width = c.fullW;
    canvas.height = c.fullH;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = CFG.areaFill;
    ctx.fillRect(0, 0, c.fullW, c.fullH);

    if (!special) {
      GLC.Ads.draw(ctx, ad, 0, 0, c.fullW, c.fullH);
    } else {
      GLC.Ads.draw(ctx, ad, 0, 0, c.halfW, c.halfH);
      const info = GLC.Panel.draw(ctx, { x: c.halfW, y: 0, w: c.fullW - c.halfW, h: c.fullH }, prizeRes.prizes);
      canvas._panelMetrics = info.metrics;
    }
    return canvas;
  }

  function showPreviewCanvas(cv) {
    const pc = $("previewCanvas");
    pc.width = cv.width;
    pc.height = cv.height;
    pc.getContext("2d").drawImage(cv, 0, 0);
    const o = $("areaOverlay");
    try {
      o.style.backgroundImage = "url(" + cv.toDataURL("image/jpeg", 0.85) + ")";
      o.classList.add("has-img");
    } catch (e) { /* ignore */ }
  }

  function setBusy(b) {
    state.busy = b;
    $("makePreview").disabled = b;
    $("makePdf").disabled = b;
  }
  function progress(pct, label) {
    $("progressWrap").classList.remove("hidden");
    $("progressBar").value = pct;
    $("progressLabel").textContent = label || "";
  }

  async function onPreview() {
    if (state.busy) return;
    setBusy(true);
    status("Creating advertisement preview…");
    try {
      const cv = await buildComposite();
      showPreviewCanvas(cv);
      status("✓ Advertisement preview ready.", "ok");
    } catch (e) {
      status("✗ " + e.message, "bad");
    } finally {
      setBusy(false);
    }
  }

  async function onMakePdf() {
    if (state.busy) return;
    setBusy(true);
    status("Working…");
    try {
      progress(2, "শুরু হচ্ছে…");
      if (!state.pdf) throw new Error("প্রথমে Lottery Result PDF Upload করুন (ধাপ ১)।");
      const missing = GLC.Pdf.libsReady();
      if (missing.length) throw new Error("PDF Library লোড হয়নি: " + missing.join(", ") + "। Page Reload (F5) করুন।");
      const area = readAreaInputs();
      const areaErr = GLC.Pdf.validateArea(area);
      if (areaErr) throw new Error("Replacement Area: " + areaErr);
      state.area = area;
      const pn = selectedPageNumber();
      if (!Number.isFinite(pn)) throw new Error("সঠিক পৃষ্ঠা নম্বর দিন (১ থেকে " + state.pdf.pageCount + ")।");

      progress(5, "Advertisement তৈরি হচ্ছে…");
      const composite = await buildComposite();
      showPreviewCanvas(composite);

      const result = await GLC.Pdf.build(state.pdf.bytes, pn - 1, area, composite, progress, { stretch: !GLC.Ads.options.keepProportion });

      const blob = new Blob([result.bytes], { type: "application/pdf" });
      const outName = state.pdf.file.name.replace(/\.pdf$/i, "") + "_UPDATED.pdf";

      progress(92, "Preview তৈরি হচ্ছে…");
      try {
        await GLC.Pdf.renderPage(state.pdf.pdfjsDoc, pn, 700, $("beforeCanvas"));
        await GLC.Pdf.renderBytes(result.bytes, pn, 700, $("afterCanvas"));
        $("beforeAfter").classList.remove("hidden");
      } catch (pe) {
        showWarn("PDF তৈরি হয়েছে, কিন্তু Preview দেখানো যায়নি: " + pe.message);
      }

      if (state.outUrl) { try { URL.revokeObjectURL(state.outUrl); } catch (e) { /* ignore */ } }
      state.outUrl = U.downloadBlob(blob, outName);
      const dl = $("downloadLink");
      dl.href = state.outUrl;
      dl.setAttribute("download", outName);
      $("downloadRow").classList.remove("hidden");

      progress(100, "সম্পন্ন");
      status("✓ নতুন PDF তৈরি হয়েছে (" + U.humanSize(result.bytes.length) + ") এবং Download শুরু হয়েছে: " + outName + " — Original ফাইল অপরিবর্তিত আছে।", "ok");
      state.lastResult = { bytes: result.bytes, name: outName, placement: result.placement };
    } catch (e) {
      progress(0, "");
      status("✗ " + e.message, "bad");
    } finally {
      setBusy(false);
    }
  }

  /* ---------------- Init ---------------- */
  function fillDims() {
    if ($("appVer")) $("appVer").textContent = CFG.appVersion;
    const c = CFG.canvas;
    document.querySelectorAll('[data-dim="full"]').forEach((n) => { n.textContent = c.fullW + " × " + c.fullH + " px"; });
    document.querySelectorAll('[data-dim="half"]').forEach((n) => { n.textContent = c.halfW + " × " + c.halfH + " px"; });
  }

  function init() {
    if (state.initialized) return;
    state.initialized = true;

    fillDims();
    const missing = GLC.Pdf.libsReady();
    if (missing.length) showError("PDF Library লোড হয়নি: " + missing.join(", ") + "।\nPage Reload (F5) করুন; সমস্যা থাকলে README-র Troubleshooting দেখুন।");

    // Area
    const saved = loadSavedArea();
    state.area = saved || Object.assign({}, CFG.defaultArea);
    writeAreaInputs(state.area);
    ["xPos", "yPos", "wPos", "hPos"].forEach((id) => $(id).addEventListener("input", onAreaInput));
    $("saveArea").addEventListener("click", onSaveArea);
    $("resetArea").addEventListener("click", onResetArea);
    $("pageNo").addEventListener("change", () => {
      renderAreaPreview().then(() => ($("autoDetect").checked ? runDetect(false) : null)).catch((e) => showWarn(e.message));
    });
    $("redetect").addEventListener("click", () => { runDetect(true).catch((e) => showWarn(e.message)); });
    $("autoDetect").addEventListener("change", () => { if ($("autoDetect").checked && state.pdf) runDetect(true).catch((e) => showWarn(e.message)); });
    $("keepProportion").addEventListener("change", () => { GLC.Ads.options.keepProportion = $("keepProportion").checked; });

    // Account details
    $("accountForm").addEventListener("submit", onProfileSubmit);
    $("pfEdit").addEventListener("click", () => refreshProfileUI(true));
    $("pfCancel").addEventListener("click", () => refreshProfileUI(false));
    $("pfMain").addEventListener("input", onProfileMainInput);
    $("pfEmblem").addEventListener("input", () => { $("pfEmblem").dataset.touched = $("pfEmblem").value ? "1" : ""; });

    // Activation
    $("activateBtn").addEventListener("click", onActivate);
    $("activationInput").addEventListener("keydown", (e) => { if (e.key === "Enter") onActivate(); });
    $("deactivateBtn").addEventListener("click", onDeactivate);

    // Mode, Prompt
    document.querySelectorAll('input[name="mode"]').forEach((r) => r.addEventListener("change", updateMode));
    $("copyPrompt").addEventListener("click", () => { onCopyPrompt().catch((e) => showError(e.message)); });
    $("openTool").addEventListener("click", () => { onOpenTool().catch((e) => showError(e.message)); });
    document.querySelectorAll('input[name="tool"]').forEach((r) => r.addEventListener("change", updateTool));
    try {
      const st = localStorage.getItem(CFG.toolStorageKey);
      if (st && CFG.tools[st]) {
        const r = document.querySelector('input[name="tool"][value="' + st + '"]');
        if (r) r.checked = true;
      }
    } catch (e) { /* ignore */ }

    // Uploads
    $("pdfFile").addEventListener("change", (e) => { onPdfChange(e).catch((err) => showError(err.message)); });
    $("fullAd").addEventListener("change", (e) => { onAdChange("full", e).catch((err) => showError(err.message)); });
    $("halfAd").addEventListener("change", (e) => { onAdChange("half", e).catch((err) => showError(err.message)); });

    // Prize cards
    GLC.Prizes.init();

    // Actions
    $("makePreview").addEventListener("click", onPreview);
    $("makePdf").addEventListener("click", onMakePdf);

    updateTool();

    // ফন্ট আগেই লোড শুরু (Winner Panel-এর জন্য)
    GLC.Panel.loadFonts().then((r) => {
      if (!r.ok) showWarn("কিছু ফন্ট লোড হয়নি (" + r.failed.join(", ") + ")। Winner Panel সাধারণ ফন্টে আঁকা হবে।");
    });

    if (GLC.Activation.isActivated()) showApp();
    else showActivation();
  }

  window.addEventListener("error", (e) => {
    if (e && e.message && !/ResizeObserver/.test(e.message)) showError("অপ্রত্যাশিত ত্রুটি: " + e.message);
  });
  window.addEventListener("unhandledrejection", (e) => {
    const m = e && e.reason && (e.reason.message || String(e.reason));
    if (m) showError("অপ্রত্যাশিত ত্রুটি: " + m);
  });

  GLC.App = { state, init, buildComposite, currentPrompt, runDetect, refreshProfileUI };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
