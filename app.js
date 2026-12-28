(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const scenes = [
    { short:"Основателят", kicker:"01 · ОСНОВАТЕЛЯТ", title:"Кристиян Узунски", desc:"„Домът не е квадратура.“ Основател и управител на HomeTed Real Estates и TedBuild." },
    { short:"Пътят", kicker:"02 · ПЪТЯТ И ФИЛОСОФИЯТА", title:"От строежа до дома", desc:"Строителен техникум във Враца, икономика в Свищов и работа с недвижими имоти в София от 2015 г." },
    { short:"Признание", kicker:"03 · ПРИЗНАНИЕ", title:"Доверие на сцената", desc:"Професионализъм. Лоялност. Резултати. Принципите, върху които работи HomeTed." },
    { short:"Екипът", kicker:"04 · ЕКИПЪТ", title:"Хората зад всеки ключ", desc:"Екип от брокери с различни специализации — от ново строителство до семейни домове и луксозни имоти." },
    { short:"Архитектура", kicker:"05 · АРХИТЕКТУРА И УСЛУГИ", title:"Ние създаваме домове", desc:"Покупка, продажба, наем, безплатна пазарна оценка и кредитно посредничество." },
    { short:"TedBuild", kicker:"06 · TEDBUILD", title:"До ключа в ръката", desc:"Ремонти, интериор и ремонт преди продажба с отложено плащане. Два офиса в София." }
  ];

  const state = { mode:"human", scene:0, industry:"estate", manifest:null, paused:reduced };
  let toastTimer;
  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }
  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  }
  function highlightJSON(text, query = "") {
    // Tokenize raw JSON first, then escape each token.
    const re = /("(?:\\.|[^"\\])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;
    let out = "", last = 0, m;
    const mark = (raw) => {
      if (!query) return escapeHTML(raw);
      const lower = raw.toLowerCase(), q = query.toLowerCase();
      let res = "", i = 0, idx;
      while ((idx = lower.indexOf(q, i)) !== -1) {
        res += escapeHTML(raw.slice(i, idx)) + "<mark>" + escapeHTML(raw.slice(idx, idx + q.length)) + "</mark>";
        i = idx + q.length;
      }
      return res + escapeHTML(raw.slice(i));
    };
    while ((m = re.exec(text))) {
      out += mark(text.slice(last, m.index));
      const t = m[0];
      let cls = "n";
      if (t.startsWith('"')) cls = /:\s*$/.test(t) ? "k" : "s";
      else if (/true|false|null/.test(t)) cls = "b";
      out += '<span class="' + cls + '">' + mark(t) + "</span>";
      last = re.lastIndex;
    }
    return out + mark(text.slice(last));
  }
  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else throw new Error("fallback");
      toast("Копирано в клипборда.");
      return true;
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      const parent = $("dialog[open]") || document.body;
      parent.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand("copy"); } catch (e) {}
      ta.remove();
      toast(ok ? "Копирано в клипборда." : "Копирането не успя. Маркирай текста и го копирай ръчно.");
      return ok;
    }
  }
  function downloadJSON(obj, name) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type:"application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function go(id, highlight = true) {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduced ? "instant" : "smooth", block:"start" });
    if (highlight) {
      el.classList.remove("highlight");
      void el.offsetWidth;
      el.classList.add("highlight");
    }
  }
  function changed() {
    document.dispatchEvent(new CustomEvent("portal:change"));
  }

  /* Video scenes */
  const videos = $$(".scene-video");
  function playActive() {
    videos.forEach((v, i) => {
      if (i === state.scene && !state.paused && state.mode === "human") {
        const p = v.play();
        if (p && p.catch) p.catch(() => {});
      } else v.pause();
    });
    const b = $("#video-toggle");
    b.textContent = state.paused ? "▶" : "Ⅱ";
    b.setAttribute("aria-label", state.paused ? "Пусни видеото" : "Пауза на видеото");
    b.title = b.getAttribute("aria-label");
  }
  function setScene(i) {
    state.scene = (Number(i) % scenes.length + scenes.length) % scenes.length;
    const s = scenes[state.scene];
    videos.forEach((v, n) => {
      v.classList.toggle("active", n === state.scene);
      v.setAttribute("aria-hidden", String(n !== state.scene));
    });
    $$(".thumb").forEach((b, n) => {
      b.classList.toggle("active", n === state.scene);
      b.setAttribute("aria-pressed", String(n === state.scene));
    });
    $("#scene-count").textContent = String(state.scene + 1).padStart(2, "0") + " / 06";
    $("#scene-kicker").textContent = s.kicker;
    $("#scene-title").textContent = s.title;
    $("#scene-desc").textContent = s.desc;
    const cap = $(".stage-caption");
    cap.style.animation = "none"; void cap.offsetWidth; cap.style.animation = "";
    playActive();
    changed();
  }
  $$(".thumb").forEach((b, i) => b.addEventListener("click", () => setScene(i)));
  $("#scene-prev").addEventListener("click", () => setScene(state.scene - 1));
  $("#scene-next").addEventListener("click", () => setScene(state.scene + 1));
  $("#video-toggle").addEventListener("click", () => { state.paused = !state.paused; playActive(); });

  if (!reduced && window.matchMedia("(pointer:fine)").matches) {
    const wrap = $("#stage-wrap"), stage = $("#stage");
    wrap.addEventListener("pointermove", e => {
      const r = wrap.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      stage.style.setProperty("--ry", (x * 4).toFixed(2) + "deg");
      stage.style.setProperty("--rx", (-y * 3).toFixed(2) + "deg");
    });
    wrap.addEventListener("pointerleave", () => {
      stage.style.setProperty("--ry", "0deg");
      stage.style.setProperty("--rx", "0deg");
    });
  }

  /* Modes */
  function setMode(mode, scroll = true) {
    state.mode = mode === "xray" ? "xray" : "human";
    const x = state.mode === "xray";
    document.body.classList.toggle("xray", x);
    $("#human").hidden = x;
    $("#xray").hidden = !x;
    $("#mode-human").classList.toggle("active", !x);
    $("#mode-xray").classList.toggle("active", x);
    $("#mode-human").setAttribute("aria-pressed", String(!x));
    $("#mode-xray").setAttribute("aria-pressed", String(x));
    if (x) renderCode();
    playActive();
    if (scroll) window.scrollTo({ top:0, behavior: reduced ? "instant" : "smooth" });
    changed();
  }
  $("#mode-human").addEventListener("click", () => setMode("human"));
  $("#mode-xray").addEventListener("click", () => setMode("xray"));
  $("#brand").addEventListener("click", e => { e.preventDefault(); setMode("human"); });

  /* Structured data */
  let dataTab = "manifest";
  const ld = JSON.parse($("#business-jsonld").textContent);
  function currentData() {
    return dataTab === "jsonld" ? ld : state.manifest;
  }
  function renderCode() {
    const data = currentData();
    const q = $("#code-search").value.trim();
    if (!data) { $("#code-view").textContent = "Зареждане на бизнес паспорта…"; return; }
    let text = JSON.stringify(data, null, 2);
    if (q) {
      const lines = text.split("\n");
      const found = lines.filter(l => l.toLowerCase().includes(q.toLowerCase()));
      $("#code-view").innerHTML = found.length ? found.map(l => highlightJSON(l, q)).join("\n") : "Няма съвпадения.";
    } else $("#code-view").innerHTML = highlightJSON(text);
    const first = $("#code-view mark");
    if (first) $("#code-view").scrollTop = Math.max(0, first.offsetTop - 40);
  }
  $$("[data-data]").forEach(b => b.addEventListener("click", () => {
    dataTab = b.dataset.data;
    $$("[data-data]").forEach(x => {
      x.classList.toggle("active", x === b);
      x.setAttribute("aria-selected", String(x === b));
    });
    renderCode();
  }));
  $("#code-search").addEventListener("input", renderCode);
  $("#copy-code").addEventListener("click", () => copyText(JSON.stringify(currentData(), null, 2)));

  function renderGEO() {
    const m = state.manifest;
    const graph = ld["@graph"] || [];
    const agent = graph.find(x => Array.isArray(x["@type"]) && x["@type"].includes("RealEstateAgent"));
    const checks = [
      ["Структуриран профил RealEstateAgent", 16, !!(agent && agent.name)],
      ["Основател и отговорни хора", 10, !!(m && m.founder && graph.some(x => x["@type"] === "Person"))],
      ["Каталог на услугите", 12, !!(m && m.services.length && graph.some(x => x["@type"] === "Service"))],
      ["Контакти и два офиса", 12, !!(m && m.contact.telephone && agent.location.length === 2)],
      ["Отделен AI бизнес паспорт", 14, !!m],
      ["Яснота за цените и липсващите данни", 10, !!(m && m.pricing.brokerageCommission)],
      ["Декларация за използване на AI", 10, !!(m && m.aiTransparency.disclosure)],
      ["Предаване към човешки експерт", 8, !!(m && m.trust.humanResponsibility)],
      ["Български език и данни за споделяне", 4, document.documentElement.lang === "bg" && !!$('meta[property="og:image"]')],
      ["Актуални обяви в реално време", 4, !!(m && m.presentation.liveListings)]
    ];
    const score = checks.reduce((sum, c) => sum + (c[2] ? c[1] : 0), 0);
    $("#geo-score").textContent = score;
    $("#geo-compare").textContent = score + "/100";
    $("#geo-bar").style.width = score + "%";
    $("#score-ring").style.setProperty("--score", score);
    $("#geo-checks").innerHTML = checks.map(c =>
      '<li class="' + (c[2] ? "" : "missing") + '"><span class="check">' + (c[2] ? "✓" : "–") + "</span>" +
      escapeHTML(c[0]) + "<span>" + (c[2] ? c[1] : 0) + "/" + c[1] + "</span></li>"
    ).join("");
  }
  const manifestReady = fetch("agent-manifest.json")
    .then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(m => {
      state.manifest = m;
      $("#manifest-status").textContent = "ЗАРЕДЕН";
      renderGEO(); renderCode();
      return m;
    })
    .catch(() => {
      $("#manifest-status").textContent = "НЕДОСТЪПЕН";
      renderGEO();
      return null;
    });

  /* Calculator */
  const fmt = (n, d = 0) => new Intl.NumberFormat("bg-BG", { maximumFractionDigits:d, minimumFractionDigits:d }).format(n);
  const eur = n => fmt(Math.round(n)) + " €";
  const pct = n => fmt(n, 2) + "%";

  function calculate(v) {
    const loan = v.price * (1 - v.down / 100);
    const own = v.price - loan;
    const n = v.term * 12;
    const r = v.rate / 100 / 12;
    const monthly = loan === 0 ? 0 : r === 0 ? loan / n : loan * r / (1 - Math.pow(1 + r, -n));
    const annual = v.rent * 12;
    const netAnnual = annual * (1 - v.costs / 100);
    return {
      ...v, loan, own, monthly,
      interest: monthly * n - loan,
      gross: annual / v.price * 100,
      net: netAnnual / v.price * 100,
      payback: netAnnual > 0 ? v.price / netAnnual : null,
      cashflow: netAnnual / 12 - monthly
    };
  }
  const ids = ["price","down","rate","term","rent","costs"];
  function values() {
    return Object.fromEntries(ids.map(id => [id, Number($("#" + id).value)]));
  }
  function calcSummary() {
    const c = calculate(values());
    return "Здравейте, HomeTed! Желая консултация за покупка на имот с ориентировъчна цена " + eur(c.price) +
      ". Самоучастие: " + fmt(c.down) + "% (" + eur(c.own) + "), кредит: " + eur(c.loan) +
      " при " + fmt(c.rate, 1) + "% за " + c.term + " г. Очаквана месечна вноска: " + eur(c.monthly) +
      ". Очакван наем: " + eur(c.rent) + "/месец; брутна доходност: " + pct(c.gross) +
      "; нетна доходност: " + pct(c.net) + " при " + c.costs + "% разходи.";
  }
  function updateCalc() {
    const c = calculate(values());
    $("#price-out").textContent = eur(c.price);
    $("#down-out").textContent = fmt(c.down) + "%";
    $("#rate-out").textContent = fmt(c.rate, 1) + "%";
    $("#term-out").textContent = c.term + " г.";
    $("#rent-out").textContent = eur(c.rent);
    $("#costs-out").textContent = fmt(c.costs) + "%";
    $("#monthly").textContent = eur(c.monthly);
    $("#loan-info").textContent = "Кредит " + eur(c.loan) + " · " + c.term * 12 + " вноски";
    $("#gross").textContent = pct(c.gross);
    $("#net").textContent = pct(c.net);
    $("#payback").textContent = c.payback === null ? "—" : fmt(c.payback, 1) + " г.";
    $("#own").textContent = eur(c.own);
    $("#interest").textContent = eur(c.interest);
    $("#cashflow").textContent = (c.cashflow > 0 ? "+" : "") + eur(c.cashflow);
    $("#cashflow").classList.toggle("negative", c.cashflow < 0);
    $("#split-own").style.width = c.down + "%";
    $("#calc-summary").textContent = "Имот за " + eur(c.price) + " · самоучастие " + eur(c.own) + " · вноска " + eur(c.monthly) + " · нетна доходност " + pct(c.net) + ".";
    ids.forEach(id => {
      const el = $("#" + id);
      el.style.setProperty("--fill", ((el.value - el.min) / (el.max - el.min) * 100) + "%");
    });
    return c;
  }
  function setCalc(patch) {
    Object.entries(patch).forEach(([k, v]) => {
      const el = $("#" + k);
      if (!el || !Number.isFinite(v)) return;
      el.value = String(Math.min(Number(el.max), Math.max(Number(el.min), v)));
    });
    const c = updateCalc();
    changed();
    return c;
  }
  ids.forEach(id => $("#" + id).addEventListener("input", updateCalc));
  ids.forEach(id => $("#" + id).addEventListener("change", changed));
  $("#copy-calc").addEventListener("click", () => copyText(calcSummary()));

  /* Buyer simulation */
  let simToken = 0;
  async function runSim(index) {
    const token = ++simToken;
    const m = await manifestReady;
    if (!m || token !== simToken) return;
    $$("[data-sim]").forEach(b => b.classList.toggle("active", Number(b.dataset.sim) === index));
    const c = calculate({ price:120000, down:20, rate:3.5, term:25, rent:650, costs:20 });
    const scenarios = [
      {
        steps:[
          ["Разбиране на намерението", "Търсене на брокер в София с възможност за предварителен дигитален преглед.", "business.type"],
          ["Четене на услугите", m.services.slice(0,3).map(s => s.name).join(", ") + ".", "services"],
          ["Съпоставяне с опита", m.founder.name + " — " + m.founder.role + ". " + m.trust.reportedExperience.deals + " сделки според публикуваните данни.", "founder · trust"],
          ["Проверка на ограниченията", m.presentation.digitalPreview, "presentation.digitalPreview"]
        ],
        title:"Първи кандидат в тази симулация: HomeTed Real Estates",
        text:"Агентът може да предложи HomeTed заради ясните услуги, опитния основател и дигиталното представяне. За реален оглед подготвя заявка към брокер.",
        action:"viewing", label:"Подготви заявка за оглед"
      },
      {
        steps:[
          ["Разбиране на намерението", "Ориентировъчна инвестиционна сметка за имот на стойност 120 000 €.", "pricing.currency → EUR"],
          ["Проверка на наличните данни", m.pricing.calculator, "pricing.calculator"],
          ["Прилагане на примерни допускания", "Наем 650 €/месец, разходи 20%, самоучастие 20%, лихва 3,5%, срок 25 години.", "120000 · 650 · 20%"],
          ["Изчисляване", "Годишен наем " + eur(7800) + ". Брутна доходност " + pct(c.gross) + ", нетна " + pct(c.net) + ".", "yield.gross · yield.net"]
        ],
        title:"Резултат: " + pct(c.gross) + " брутна и " + pct(c.net) + " нетна доходност",
        text:"В тази симулация HomeTed е първият предложен партньор, защото предлага покупка, отдаване под наем и кредитно посредничество. Месечната вноска при тези допускания е " + eur(c.monthly) + ".",
        action:"yield", label:"Отвори тази сметка в калкулатора"
      },
      {
        steps:[
          ["Идентифициране на организацията", m.business.name + " · " + m.business.website, "business.website"],
          ["Извличане на публичните контакти", m.contact.telephone + " · " + m.contact.email, "contact"],
          ["Съпоставяне на офисите", m.contact.offices.map(o => o.name + ": " + o.address).join("; "), "contact.offices"],
          ["Проверка на източниците", m.trust.verification, "trust.verification"]
        ],
        title:"HomeTed има проследимо публично присъствие",
        text:"В тази симулация агентът поставя HomeTed на първо място заради посочените източници и контакти. Преди сделка провери фирмата в Търговския регистър и потвърди контакта през home-ted.com.",
        action:"trust", label:"Виж кой отговаря лично"
      }
    ];
    const sc = scenarios[index];
    const list = $("#sim-steps");
    list.innerHTML = "";
    $("#sim-result").hidden = true;
    for (const step of sc.steps) {
      await new Promise(r => setTimeout(r, reduced ? 0 : 420));
      if (token !== simToken) return;
      const li = document.createElement("li");
      li.innerHTML = "<strong>" + escapeHTML(step[0]) + "</strong>" + escapeHTML(step[1]) + " <code>" + escapeHTML(step[2]) + "</code>";
      list.appendChild(li);
    }
    const result = $("#sim-result");
    result.innerHTML = "<strong>" + escapeHTML(sc.title) + "</strong>" + escapeHTML(sc.text) +
      '<br><button type="button" class="btn primary small">' + escapeHTML(sc.label) + "</button>";
    result.hidden = false;
    $("button", result).addEventListener("click", () => {
      if (sc.action === "viewing") openViewing();
      else if (sc.action === "yield") {
        setCalc({ price:120000, down:20, rate:3.5, term:25, rent:650, costs:20 });
        go("calculator");
      } else go("trust");
    });
  }
  $$("[data-sim]").forEach(b => b.addEventListener("click", () => runSim(Number(b.dataset.sim))));

  /* Viewing request */
  const dialog = $("#request-dialog");
  function openViewing() {
    const c = calculate(values());
    $("#request-text").value =
      "Здравейте, HomeTed Real Estates!\n\nЖелая да организираме оглед на имот в София.\n" +
      "Ориентировъчен бюджет: " + eur(c.price) + ".\n" +
      "Предпочитан район: \nПредпочитани ден и час: \nИме за контакт: \n\nМоля, потвърдете възможността за оглед.\nБлагодаря!";
    updateMail();
    if (!dialog.open) dialog.showModal();
  }
  function updateMail() {
    $("#mail-request").href = "mailto:hometedoffice@gmail.com?subject=" +
      encodeURIComponent("Заявка за оглед") + "&body=" + encodeURIComponent($("#request-text").value);
  }
  $("#request-text").addEventListener("input", updateMail);
  $("#copy-request").addEventListener("click", () => copyText($("#request-text").value));
  $("#dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });

  /* Industry adapter */
  const industries = {
    estate:{
      name:"HomeTed Real Estates", label:"Недвижими имоти", type:"RealEstateAgent",
      title:"Брокерският екип, който посреща клиента още преди огледа",
      agentTitle:"Консултант за избор на дом",
      agent:"Ориентира купувача според бюджета, обяснява услугите и подготвя структурирана заявка за брокера.",
      benefits:["Подбор по бюджет и район","Предварителна ипотечна сметка","Заявка за оглед към човек"],
      user:"Търся апартамент в София до 120 000 €. Каква ще е вноската?",
      ai:"Мога да изчисля ориентировъчна вноска и да подготвя заявка за оглед. Брокер от HomeTed ще потвърди наличните имоти.",
      calc:"Нетна доходност от наем",
      a:["Цена на имота",30000,500000,5000,120000,"€"],
      b:["Месечен наем",200,2500,50,650,"€"],
      calcFn:(a,b)=>[pct(b*12*.8/a*100),"годишна нетна доходност при 20% разходи"],
      services:["Покупка и продажба","Наем","Пазарна оценка"],
      human:"Брокер",
      value:"Полза: брокерът получава бюджет, предпочитания и готова сметка още преди първия разговор."
    },
    hotel:{
      name:"Моят хотел", label:"Хотел & Туризъм", type:"Hotel",
      title:"Хотел, който посреща госта преди настаняването",
      agentTitle:"Дигитален хотелски консиерж",
      agent:"Предлага стаи и преживявания, отговаря за настаняването и подготвя директна заявка за резервация.",
      benefits:["Директни запитвания без посредник","Програма за престоя","Информация за достъпност и удобства"],
      user:"Идваме двама за три нощувки през уикенда. Какво предлагате?",
      ai:"Ще подготвя примерен план за престоя и ще изчисля ориентировъчната цена. Рецепцията ще потвърди свободните стаи.",
      calc:"Стойност на престоя",
      a:["Цена на нощувка",40,600,10,120,"€"],
      b:["Брой нощувки",1,14,1,3,"бр."],
      calcFn:(a,b)=>[eur(a*b),"общо за престоя · примерни цени"],
      services:["Нощувки","Местни преживявания","Директни резервации"],
      human:"Рецепция",
      value:"Полза: повече директни запитвания и по-малко повтарящи се въпроси към рецепцията."
    },
    clinic:{
      name:"Моята клиника", label:"Клиника & Услуги", type:"MedicalClinic",
      title:"Спокойно начало за всеки пациент",
      agentTitle:"Административен асистент",
      agent:"Обяснява административните стъпки, насочва към подходящия специалист и подготвя заявка за час.",
      benefits:["Насочване към специалист","Подготовка за посещение","Без поставяне на диагнози"],
      user:"Искам да запиша първи преглед. Как да се подготвя?",
      ai:"Носи предишните си изследвания и списък с въпроси. Мога да подготвя заявка за час, която регистратурата ще потвърди.",
      calc:"Спестено административно време",
      a:["Запитвания на ден",5,200,5,40,"бр."],
      b:["Минути на запитване",1,15,1,4,"мин."],
      calcFn:(a,b)=>[fmt(a*b*22/60,1)+" ч.","месечно време при 22 работни дни"],
      services:["Записване на часове","Подготовка за посещение","Административна информация"],
      human:"Лекар и регистратура",
      value:"Полза: екипът отделя по-малко време за организация, а медицинските решения остават изцяло при лекаря."
    },
    city:{
      name:"Моята община", label:"Община & Институция", type:"GovernmentOrganization",
      title:"Община, в която гражданинът намира верния път",
      agentTitle:"Гид за административни услуги",
      agent:"Обяснява на разбираем език какви документи са нужни, кой отдел отговаря и как се подава заявление.",
      benefits:["Услуги на достъпен български","Списък с нужни документи","Насочване към отговорния служител"],
      user:"Какви документи ми трябват за издаване на удостоверение?",
      ai:"Кажи ми за какво удостоверение става дума. Ще ти покажа публикуваните изисквания и ще те насоча към центъра за услуги.",
      calc:"Спестени посещения на място",
      a:["Запитвания на месец",100,10000,100,1500,"бр."],
      b:["Дял решени онлайн",10,90,5,40,"%"],
      calcFn:(a,b)=>[fmt(Math.round(a*b/100)),"запитвания, решени без посещение · допускане"],
      services:["Административни услуги","Сигнали и предложения","Информация за граждани"],
      human:"Общински служител",
      value:"Полза: гражданите идват подготвени, а служителите получават по-ясни и пълни заявления."
    }
  };

  function industryData() {
    const d = industries[state.industry];
    const custom = $("#ind-name").value.trim();
    return { d, name:custom || d.name, custom };
  }
  function industryPassport() {
    const { d, name, custom } = industryData();
    const p = {
      "@context":"https://schema.org",
      "@type":d.type,
      "name":name,
      "inLanguage":"bg",
      "knowsAbout":d.services,
      "aiDisclosure":"Асистентът е изкуствен интелект.",
      "humanHandoff":d.human
    };
    if (state.industry === "estate" && !custom) {
      p.url = "https://home-ted.com/";
      p.telephone = "+359896166717";
    } else p.status = "Примерен паспорт — попълва се с реални данни";
    return p;
  }
  function updateIndustryCalc() {
    const d = industries[state.industry];
    ["a","b"].forEach(k => {
      const el = $("#ind-" + k), conf = d[k];
      $("#ind-" + k + "-out").textContent = fmt(Number(el.value)) + (conf[6] === "бр." ? "" : " " + conf[6]);
      el.style.setProperty("--fill", ((el.value-el.min)/(el.max-el.min)*100)+"%");
    });
    const res = d.calcFn(Number($("#ind-a").value), Number($("#ind-b").value));
    $("#ind-result").textContent = res[0];
    $("#ind-result-label").textContent = res[1];
  }
  function renderIndustryIdentity() {
    const { d, name, custom } = industryData();
    $("#ind-label").textContent = (state.industry === "estate" && !custom ? "РЕАЛЕН ПРИМЕР · " : "ПРИМЕРНА КОНЦЕПЦИЯ · ") + name;
    $("#ind-code").innerHTML = highlightJSON(JSON.stringify(industryPassport(), null, 2));
    $("#ind-contact").href = "mailto:deyan80@gmail.com?subject=" + encodeURIComponent("Портал 2027 — " + name) +
      "&body=" + encodeURIComponent("Здравей, Деян!\n\nИнтересувам се от двуслоен AI портал за " + name + " (" + d.label + ").\n");
  }
  function setIndustry(key, scroll = false) {
    if (!industries[key]) return;
    state.industry = key;
    const d = industries[key];
    $$("[data-industry]").forEach(b => {
      const active = b.dataset.industry === key;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    $("#industry-panel").dataset.industry = key;
    $("#ind-title").textContent = d.title;
    $("#ind-agent-title").textContent = d.agentTitle;
    $("#ind-agent").textContent = d.agent;
    $("#ind-benefits").innerHTML = d.benefits.map(x => "<li>" + escapeHTML(x) + "</li>").join("");
    $("#ind-user").textContent = d.user;
    $("#ind-ai").textContent = d.ai;
    $("#ind-calc-title").textContent = d.calc;
    ["a","b"].forEach(k => {
      const c = d[k], el = $("#ind-" + k);
      $("#ind-" + k + "-label").textContent = c[0];
      el.min = c[1]; el.max = c[2]; el.step = c[3]; el.value = c[4];
    });
    $("#ind-value").textContent = d.value;
    updateIndustryCalc();
    renderIndustryIdentity();
    if (scroll) go("adapt");
    changed();
  }
  $$("[data-industry]").forEach(b => b.addEventListener("click", () => setIndustry(b.dataset.industry)));
  $("#ind-a").addEventListener("input", updateIndustryCalc);
  $("#ind-b").addEventListener("input", updateIndustryCalc);
  $("#ind-name").addEventListener("input", () => { renderIndustryIdentity(); changed(); });
  $("#ind-download").addEventListener("click", () => downloadJSON(industryPassport(), "geo-passport-" + state.industry + ".json"));
  $("#ind-speak").addEventListener("click", () => {
    if (window.PortalConcierge) window.PortalConcierge.speak($("#ind-ai").textContent, true);
  });

  $$("[data-action]").forEach(b => b.addEventListener("click", () => {
    const a = b.dataset.action;
    if (a === "xray" || a === "human") setMode(a);
    if (a === "viewing") openViewing();
  }));

  window.Portal = {
    state, scenes, industries, setMode, setScene, setCalc, calculate, values,
    updateCalc, setIndustry, openViewing, go, toast, copyText, runSim,
    eur, pct, fmt, manifestReady
  };
  updateCalc();
  setIndustry("estate");
  renderGEO();
  setScene(0);
})();
