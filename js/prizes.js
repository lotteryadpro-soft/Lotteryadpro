/* =====================================================================
   prizes.js — Special Prize তথ্য (১/২/৩টি Prize Card), হিসাব ও যাচাই
   - ১ → ২ → ৩ বদলালে আগে লেখা তথ্য হারায় না (data আলাদা array-তে থাকে)
   - Total Winning Amount = Base Prize × Ticket Sem (Indian format)
   ===================================================================== */
(function () {
  "use strict";
  const GLC = (window.GLC = window.GLC || {});
  const { $, el, formatINR, calcTotal } = GLC.Utils;

  const AMOUNT_RE = /^\d{1,10}(\.\d{1,2})?$/;
  let data = null; // [{name,ticket,sem,base}] × ৩
  let count = 1;
  const cardRefs = []; // render-করা Card-এর element-গুলো

  function initData() {
    const sem = GLC.CONFIG.defaultSem;
    data = [0, 1, 2].map(() => ({ name: "", ticket: "", sem, base: "" }));
  }

  function totalFor(p) {
    const v = String(p.base).trim();
    if (!AMOUNT_RE.test(v)) return NaN;
    const n = Number(v);
    return n > 0 ? calcTotal(n, p.sem) : NaN;
  }

  function updateTotalView(i) {
    const ref = cardRefs[i];
    if (!ref) return;
    const t = totalFor(data[i]);
    ref.total.textContent = Number.isFinite(t) ? "₹" + formatINR(t) : "₹0.00";
    ref.total.classList.toggle("empty", !Number.isFinite(t));
  }

  function setFieldError(ref, field, msg) {
    const input = ref[field];
    const note = ref[field + "Err"];
    input.classList.toggle("invalid", !!msg);
    note.textContent = msg || "";
  }

  function buildCard(i) {
    const p = data[i];
    const idp = "prize" + i + "_";
    const ref = {};

    const nameInput = el("input", { type: "text", id: idp + "name", maxlength: "24", autocomplete: "off", placeholder: "e.g. MORNING", list: "prizeNameList", value: p.name });
    const nameErr = el("div", { class: "field-err", role: "alert" });
    const chips = el("div", { class: "chips" },
      GLC.CONFIG.prizeNameSuggestions.map((s) =>
        el("button", { type: "button", class: "chip", text: s, "data-name": s })
      )
    );
    const ticketInput = el("input", { type: "text", id: idp + "ticket", maxlength: "24", autocomplete: "off", placeholder: "e.g. 55555", value: p.ticket });
    const ticketErr = el("div", { class: "field-err", role: "alert" });

    const semSel = el("select", { id: idp + "sem" },
      GLC.CONFIG.sems.map((s) => el("option", { value: String(s), text: s + " Sem" }))
    );
    semSel.value = String(p.sem);

    const baseInput = el("input", { type: "number", id: idp + "base", min: "0", step: "0.01", inputmode: "decimal", placeholder: "e.g. 10000", value: p.base });
    const baseErr = el("div", { class: "field-err", role: "alert" });
    const total = el("span", { class: "total-amount empty", id: idp + "total", text: "₹0.00" });

    const card = el("div", { class: "prize-card", "data-index": String(i) }, [
      el("h3", { text: "Prize " + (i + 1) }),
      el("div", { class: "grid" }, [
        el("div", {}, [el("label", { for: idp + "name", text: "Prize Name" }), nameInput, chips, nameErr]),
        el("div", {}, [el("label", { for: idp + "ticket", text: "Ticket No." }), ticketInput, ticketErr]),
        el("div", {}, [el("label", { for: idp + "sem", text: "Ticket Sem" }), semSel]),
        el("div", {}, [el("label", { for: idp + "base", text: "Prize Amount per Sem (₹)" }), baseInput, baseErr])
      ]),
      el("div", { class: "total-row" }, [
        el("span", { class: "total-label", text: "Total Winning Amount (Prize × Sem):" }),
        total
      ])
    ]);

    Object.assign(ref, { card, name: nameInput, nameErr, ticket: ticketInput, ticketErr, sem: semSel, base: baseInput, baseErr, total });

    nameInput.addEventListener("input", () => { p.name = nameInput.value; setFieldError(ref, "name", ""); });
    ticketInput.addEventListener("input", () => { p.ticket = ticketInput.value; setFieldError(ref, "ticket", ""); });
    semSel.addEventListener("change", () => { p.sem = Number(semSel.value); updateTotalView(i); });
    baseInput.addEventListener("input", () => { p.base = baseInput.value; setFieldError(ref, "base", ""); updateTotalView(i); });
    chips.addEventListener("click", (e) => {
      const b = e.target.closest("button[data-name]");
      if (!b) return;
      p.name = b.getAttribute("data-name");
      nameInput.value = p.name;
      setFieldError(ref, "name", "");
    });

    cardRefs[i] = ref;
    return card;
  }

  function render() {
    const root = $("prizeFields");
    root.textContent = "";
    cardRefs.length = 0;
    for (let i = 0; i < count; i++) {
      root.appendChild(buildCard(i));
      updateTotalView(i);
    }
  }

  function setCount(n) {
    const v = Number(n);
    count = v === 2 || v === 3 ? v : 1;
    render();
  }

  /**
   * সব Card যাচাই করে।
   * @returns {{ok:boolean, errors:string[], prizes:Array}}
   */
  function collect() {
    const errors = [];
    const prizes = [];
    for (let i = 0; i < count; i++) {
      const p = data[i];
      const ref = cardRefs[i];
      const name = String(p.name || "").replace(/\s+/g, " ").trim();
      const ticket = String(p.ticket || "").replace(/\s+/g, " ").trim();
      const baseStr = String(p.base || "").trim();
      let bad = false;

      if (!name) { setFieldError(ref, "name", "Prize Name লিখুন।"); errors.push("Prize " + (i + 1) + ": Prize Name খালি।"); bad = true; }
      if (!ticket) { setFieldError(ref, "ticket", "Ticket No. লিখুন।"); errors.push("Prize " + (i + 1) + ": Ticket No. খালি।"); bad = true; }
      if (!AMOUNT_RE.test(baseStr) || !(Number(baseStr) > 0)) {
        setFieldError(ref, "base", "শূন্যের বেশি সঠিক সংখ্যা লিখুন (যেমন 10000 বা 10000.50)।");
        errors.push("Prize " + (i + 1) + ": Prize Amount সঠিক নয়।");
        bad = true;
      } else if (Number(baseStr) > GLC.CONFIG.maxPrizeAmount) {
        setFieldError(ref, "base", "এত বড় অঙ্ক গ্রহণযোগ্য নয়।");
        errors.push("Prize " + (i + 1) + ": Prize Amount অনেক বেশি।");
        bad = true;
      }
      if (!GLC.CONFIG.sems.includes(Number(p.sem))) { errors.push("Prize " + (i + 1) + ": Ticket Sem সঠিক নয়।"); bad = true; }

      if (!bad) {
        prizes.push({ name, ticket, sem: Number(p.sem), base: Number(baseStr), total: calcTotal(Number(baseStr), p.sem) });
      }
    }
    return { ok: errors.length === 0, errors, prizes };
  }

  function init() {
    initData();
    // datalist একবারই বানানো হয়
    if (!$("prizeNameList")) {
      document.body.appendChild(el("datalist", { id: "prizeNameList" },
        GLC.CONFIG.prizeNameSuggestions.map((s) => el("option", { value: s }))));
    }
    const sel = $("prizeCount");
    sel.addEventListener("change", () => setCount(sel.value));
    setCount(sel.value);
  }

  GLC.Prizes = { init, collect, setCount, totalFor, getCount: () => count, _data: () => data };
})();
