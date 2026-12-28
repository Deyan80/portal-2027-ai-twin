/**
 * Изолиран BgGPT консиерж за „Портал 2027 · Жив бизнес близнак“.
 * Използва съществуващия endpoint https://bggpt-api.vercel.app/api/more.
 */
(function () {
  "use strict";
  const P = window.Portal;
  if (!P) return;
  const API = "https://bggpt-api.vercel.app/api/more";
  const LIMIT = 580;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const logs = [$("#chat-inline"), $("#chat-drawer")];
  const drawer = $("#drawer");
  const trigger = $("#floating-trigger");
  let history = [];
  let busy = false;
  let sound = false;
  let recognition = null;
  let listening = false;

  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;

  function clip(s, n = LIMIT) {
    s = String(s || "").replace(/\s+/g, " ").trim();
    if (s.length <= n) return s;
    const cut = s.slice(0, n - 1);
    const end = Math.max(cut.lastIndexOf(". "), cut.lastIndexOf("! "), cut.lastIndexOf("? "));
    return (end > n * .55 ? cut.slice(0, end + 1) : cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : n - 1)) + "…";
  }

  const KB = [
    {
      id:"page",
      keys:["страниц","портал","къде съм","какво е това","рентген","geo","гео","симулатор","сцена","сцени","видео","режим","двуслоен","как работи"],
      text:"Порталът има режим „За хора“ с 6 анимирани видеа и „Как те вижда AI агентът (GEO 2027)“ с JSON-LD, agent-manifest.json, GEO оценка 96/100 срещу примерни 24/100 и симулатор на AI купувач. Оценката е илюстративна. Сцени: 1 основател, 2 път, 3 признание, 4 екип, 5 архитектура, 6 TedBuild. Има калкулатор, матрица AI/човек и адаптер за хотел, клиника, община и имоти."
    },
    {
      id:"kristiyan",
      keys:["крист","узунски","основател","управител","собственик","шеф","кой е","роман","враца","свищов","hometed","хоум","агенц"],
      text:"Кристиян Узунски е основател и управител на HomeTed Real Estates и TedBuild. Роден е в Роман, завършил строителен техникум във Враца и икономика в Свищов, 3 години е технически ръководител на строежи. От 2015 г. е в имотите в София: 1000+ сделки, 50 000+ последователи. Мото: „Домът не е квадратура.“ Instagram @kristiqn.uzunski, TikTok @kuzunski91."
    },
    {
      id:"services",
      keys:["услуг","прода","купи","покуп","наем","оценк","кредит","tedbuild","тедбилд","ремонт","интериор","комисион","цена","цени","струва","имот"],
      text:"HomeTed (home-ted.com): „Ние не продаваме имоти. Ние създаваме домове!“ Принципи: Професионализъм, Лоялност, Резултати. Услуги: покупка, продажба, наем, безплатна пазарна оценка, кредитно посредничество (вкл. 100% финансиране според банката), TedBuild — ремонти, интериор, ремонт преди продажба с отложено плащане. Комисионите не са публикувани тук; уточняват се с агенцията."
    },
    {
      id:"contact",
      keys:["контакт","телефон","имейл","мейл","офис","адрес","свърж","оглед","софия","надежда","ндк","къде се намира"],
      text:"Контакти на HomeTed: телефон +359 89 6166 717, имейл hometedoffice@gmail.com, сайт https://home-ted.com/. Офиси в София: Офис Надежда — ж.к. Връбница 2, блок 638Б; Офис НДК — бул. „Патриарх Евтимий“ 48. Порталът само подготвя чернова на заявка за оглед; посетителят я изпраща сам."
    },
    {
      id:"team",
      keys:["екип","брокери","служител","вероника","ренета","даниел","дарина","милен","евгени","никол","виктор","кристина","иван"],
      text:"Екип на HomeTed: Вероника Илиева (мениджър офис), Ренета Кръстева (старши брокер), Даниел Митковски (ново строителство), Дарина Мандур (луксозни имоти), Милен Иванов (къщи), Евгени Иванов, Никол Карастоянова, Виктор Велчев, Кристина Димитрова (младши брокер), Иван Иванов."
    },
    {
      id:"deyan",
      keys:["деян","динев","deyan","автор","създал","създател","моят бизнес","моя бизнес","моята фирма","адапт","направи","изгради","поръча","хотел","клиника","община","колко струва"],
      text:"Деян Динев (https://deyan80.github.io/) е журналист с над 20 г. опит и създател на интерактивни уеб проекти. Той изгражда двуслойни AI портали за бизнеси и институции в цяла България: проучва фактите, създава визуален слой с видеа, GEO паспорт, гласов BgGPT консиерж и калкулатори, адаптирани за имоти, хотели, клиники и общини. Контакт: deyan80@gmail.com. Цената е по запитване."
    }
  ];

  function contextState() {
    const s = P.state;
    return "Режим: " + (s.mode === "xray" ? "AI рентген GEO 2027" : "За хора") +
      ". Сцена " + (s.scene + 1) + "/6: " + P.scenes[s.scene].title +
      ". Избрана сфера: " + P.industries[s.industry].label +
      ($("#ind-name").value.trim() ? " (" + $("#ind-name").value.trim().slice(0,40) + ")" : "") + ".";
  }

  function rank(q) {
    q = q.toLowerCase();
    return KB.map((item, index) => ({
      item, index,
      score:item.keys.reduce((n,k) => n + (q.includes(k) ? 1 : 0), 0)
    })).sort((a,b) => b.score - a.score || a.index - b.index);
  }

  function buildPayload(question, action) {
    const base1 = "Ти си BgGPT — AI консиерж на демонстрационната страница „Портал 2027 · Жив бизнес близнак (Човек + AI Агент)“ на Деян Динев (deyan80.github.io/portal-2027-ai-twin/). Пример: HomeTed Real Estates, София, основател Кристиян Узунски. Отговаряй на български с 2–3 кратки изречения, без формули, списъци и измислени факти. Пиши името Деян Динев на кирилица. Не си Кристиян. " + contextState();
    const base2 = "HomeTed Real Estates предлага покупка, продажба и наем на имоти, безплатна оценка, кредитно посредничество и ремонти чрез TedBuild. Контакт: +359 89 6166 717, hometedoffice@gmail.com. Деян Динев създава такива двуслойни портали за хора и AI агенти за бизнеси в България.";
    const ranked = rank(question + " " + (history.length > 1 ? history[history.length - 2].content : ""));
    let chosen = ranked.filter(x => x.score > 0).map(x => x.item);
    ["kristiyan","deyan","page"].forEach(id => {
      const item = KB.find(x => x.id === id);
      if (!chosen.includes(item)) chosen.push(item);
    });

    const recent = history.slice(0,-1).slice(-2).map(m => ({role:m.role, content:clip(m.content, 400)}));
    // Endpoint-ът пази ограничен брой последни съобщения и ограничена дължина.
    const maxContext = 8 - 1 - recent.length - (action ? 1 : 0);
    const chunks = [base1, base2];
    for (const item of chosen) {
      if (chunks.length >= maxContext) break;
      chunks.push(item.text);
    }
    if (action) chunks.push("Изпълнено действие на страницата: " + action + " Отговори само с едно-две изречения, потвърждаващи действието. Рентгенът винаги показва HomeTed.");
    const context = chunks.map((content,i) => ({role:i % 2 === 0 ? "user" : "assistant", content:clip(content)}));
    return {
      project:"portal-2027-ai-twin",
      zone:clip(contextState(), 200),
      messages:context.concat(recent, [{role:"user", content:clip(question)}])
    };
  }

  function add(role, text, meta) {
    const nodes = [];
    logs.forEach(log => {
      const div = document.createElement("div");
      div.className = "msg " + role;
      if (role === "typing") {
        div.className = "msg ai typing";
        div.innerHTML = "<i></i><i></i><i></i>";
        div.setAttribute("aria-label","BgGPT пише");
      } else {
        const p = document.createElement("p");
        p.textContent = text;
        div.appendChild(p);
        if (meta) {
          const sm = document.createElement("small");
          sm.textContent = meta;
          div.appendChild(sm);
        }
      }
      log.appendChild(div);
      log.scrollTop = log.scrollHeight;
      nodes.push(div);
    });
    return { remove(){ nodes.forEach(n => n.remove()); } };
  }

  function setDrawer(open) {
    drawer.hidden = !open;
    document.body.classList.toggle("drawer-open", open);
    trigger.setAttribute("aria-expanded", String(open));
    if (open) {
      const log = $("#chat-drawer");
      log.scrollTop = log.scrollHeight;
      setTimeout(() => $("input", drawer).focus({preventScroll:true}), 80);
    }
  }
  trigger.addEventListener("click", () => setDrawer(drawer.hidden));
  $("#drawer-close").addEventListener("click", () => { setDrawer(false); trigger.focus({preventScroll:true}); });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !drawer.hidden && !$("#request-dialog").open) setDrawer(false);
  });

  /* Intent recognition */
  function numberValue(raw, suffix) {
    let s = String(raw).replace(/\s/g, "");
    if (/^\d{1,3}([.,]\d{3})+$/.test(s)) s = s.replace(/[.,]/g, "");
    else s = s.replace(",", ".");
    let n = Number(s);
    if (suffix) {
      if (/^(хил|k|к)/i.test(suffix)) n *= 1000;
      if (/^(млн|милион)/i.test(suffix)) n *= 1000000;
    }
    return n;
  }

  function parseCalculator(q) {
    const patch = {};
    // Normalize thousands separators written with spaces.
    let s = q.toLowerCase().replace(/(\d)[\s\u00a0\u202f]+(?=\d{3}(?!\d))/g, "$1");
    const num = "(\\d+(?:[.,]\\d+)*)";
    const mult = "(?:\\s*(хиляди|хил\\.?|милиона|милион|млн\\.?|k|к))?";

    let m;
    const rent = s.match(new RegExp("наем(?:\\s+от|\\s+за|\\s+е|\\s*[:=])?\\s*" + num + mult));
    if (rent) patch.rent = numberValue(rent[1], rent[2]);

    const down = s.match(new RegExp("самоучастие(?:\\s+от|\\s+е|\\s*[:=])?\\s*" + num));
    if (down) patch.down = numberValue(down[1]);
    else {
      const d2 = s.match(new RegExp(num + "\\s*%\\s*самоучастие"));
      if (d2) patch.down = numberValue(d2[1]);
    }

    const rate = s.match(new RegExp("лихва(?:\\s+от|\\s+е|\\s*[:=])?\\s*" + num));
    if (rate) patch.rate = numberValue(rate[1]);
    else {
      const r2 = s.match(new RegExp(num + "\\s*%\\s*лихва"));
      if (r2) patch.rate = numberValue(r2[1]);
    }

    const term = s.match(new RegExp(num + "\\s*(?:години|година|год\\.?|г\\.)(?![а-я])"));
    if (term) patch.term = numberValue(term[1]);

    let rest = s;
    if (rent) rest = rest.replace(rent[0], " ");
    const re = new RegExp(num + mult, "g");
    const candidates = [];
    while ((m = re.exec(rest))) {
      const after = rest.slice(re.lastIndex);
      if (/^\s*(%|процент|години|година|год\.|г\.)/.test(after)) continue;
      const before = rest.slice(Math.max(0,m.index-18),m.index);
      if (/(лихва|самоучастие)(?:\s+от|\s+е|\s*[:=])?\s*$/.test(before)) continue;
      const v = numberValue(m[1],m[2]);
      if (v >= 1000) candidates.push(v);
    }
    if (candidates.length) patch.price = candidates[0];
    return patch;
  }

  function execute(text) {
    const q = text.toLowerCase().replace(/[„“”"]/g,"");
    const actions = [];
    const command = /(покажи|отвори|превключи|включи|пусни|изчисли|сметни|подготви|адаптирай|върни|скрий|изключи|искам да видя|заведи|направи|да видя|покажете|отворете|изчислете|превключете)/.test(q);

    // Industry switching
    const industrySwitch = /(превключи|адаптирай|покажи|отвори|направи|видя|режим|за моя|за моята)/.test(q);
    let industry = null;
    if (/хотел|туризъм/.test(q)) industry = "hotel";
    else if (/клиника|медицин|дентал/.test(q)) industry = "clinic";
    else if (/община|институци/.test(q)) industry = "city";
    else if (/недвижими имоти|агенция за имоти|имотния сектор/.test(q)) industry = "estate";
    if (industry && industrySwitch && !/рентген|geo/.test(q)) {
      P.setIndustry(industry, true);
      actions.push("Превключих адаптера към „" + P.industries[industry].label + "“.");
    }

    // Calculator
    if (/(изчисли|сметни|калкулатор|изчислете)/.test(q) ||
        (command && /ипотек|доходност/.test(q)) ||
        /^(ипотека|доходност)\s/.test(q)) {
      const patch = parseCalculator(q);
      const c = P.setCalc(patch);
      P.go("calculator");
      actions.push("Попълних калкулатора: цена " + P.eur(c.price) + ", самоучастие " + P.fmt(c.down) +
        "%, лихва " + P.fmt(c.rate,1) + "%, срок " + c.term + " г., наем " + P.eur(c.rent) +
        ". Месечна вноска " + P.eur(c.monthly) + "; брутна доходност " + P.pct(c.gross) +
        "; нетна доходност " + P.pct(c.net) + ".");
    }

    // Modes
    const wantsHuman = /(режим.*за хора|изглед.*за хора|върни.*хора|изключи.*рентген|скрий.*рентген|човешкия режим|човешки режим)/.test(q);
    if (wantsHuman) {
      P.setMode("human");
      actions.push("Върнах изгледа „За хора“.");
    } else if (/(рентген|x-ray|xray|geo|гео)/.test(q) && (command || /^(geo|гео|рентген)/.test(q))) {
      P.setMode("xray");
      actions.push("Включих режима „Как те вижда AI агентът (GEO 2027)“.");
    }

    // Simulator
    if (command && /симулатор|симулация|ai купувач/.test(q)) {
      P.setMode("xray");
      P.runSim(0);
      actions.push("Стартирах симулатора на AI купувач.");
    }

    // Scenes
    if (/(покажи|отвори|пусни|превключи|следваща|предишна|видя)/.test(q)) {
      let scene = -1;
      const sm = q.match(/(?:сцена|видео|кадър)\s*(?:номер|№)?\s*([1-6])/);
      if (sm) scene = Number(sm[1]) - 1;
      else if (/следващ(а|ото|о)?\s*(сцена|видео)/.test(q)) scene = P.state.scene + 1;
      else if (/предишн(а|ото|о)?\s*(сцена|видео)/.test(q)) scene = P.state.scene - 1;
      else if (/(покажи|пусни|отвори).*(екипа|екипът)/.test(q)) scene = 3;
      else if (/(покажи|пусни|отвори).*(къщата|архитектурата|вилата)/.test(q)) scene = 4;
      else if (/(покажи|пусни|отвори).*(интериора|tedbuild)/.test(q)) scene = 5;
      else if (/(покажи|пусни|отвори).*(основателя|кристиян)/.test(q)) scene = 0;
      if (scene !== -1) {
        if (P.state.mode !== "human") P.setMode("human", false);
        P.setScene(scene);
        P.go("stage-wrap");
        actions.push("Показах сцена " + (P.state.scene + 1) + ": " + P.scenes[P.state.scene].title + ".");
      }
    }

    if (/пауза|спри видеото/.test(q)) {
      P.state.paused = true; P.setScene(P.state.scene);
      actions.push("Спрях видеото на пауза.");
    }

    if (/(покажи|отвори).*(доверие|човешката премия|контакти)/.test(q)) {
      P.go("trust");
      actions.push("Отворих секцията за доверие и контакти.");
    }

    if (/(подготви|направи|създай|искам|запази|запиши|организирай).*(оглед|заявка)/.test(q)) {
      P.openViewing();
      actions.push("Подготвих чернова на заявка за оглед. Нищо не е изпратено; посетителят трябва да я прегледа и изпрати сам.");
    }
    return actions.join(" ");
  }

  function fallback(text, action) {
    if (action) return action;
    const best = rank(text)[0];
    if (best && best.score > 0) return best.item.text;
    return "Намираш се в „Портал 2027 · Жив бизнес близнак“ на Деян Динев. Мога да ти разкажа за HomeTed Real Estates и Кристиян Узунски или да изпълня команда на страницата.";
  }

  function setStatus(text) {
    $$(".voice-status").forEach(el => { el.textContent = text; });
  }

  function bulgarianVoice() {
    if (!synth) return null;
    const voices = synth.getVoices();
    return voices.find(v => /^bg([-_]|$)/i.test(v.lang)) || null;
  }

  function speak(text, force = false) {
    if (!sound && !force) return;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
      setStatus("Този браузър не поддържа озвучаване. Чети отговорите в чата.");
      P.toast("Озвучаването не се поддържа от този браузър.");
      return;
    }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/[*_#]/g,""));
    u.lang = "bg-BG";
    u.rate = 1;
    const v = bulgarianVoice();
    if (v) u.voice = v;
    u.onerror = e => {
      if (e.error !== "interrupted" && e.error !== "canceled") setStatus("Озвучаването не е достъпно в момента.");
    };
    synth.speak(u);
  }

  function renderSound() {
    $$("[data-sound]").forEach(b => {
      b.setAttribute("aria-pressed", String(sound));
      b.textContent = sound ? "Звук: вкл." : "Звук: изкл.";
      b.title = sound ? "Изключи озвучаването" : "Включи озвучаването";
      if (!synth) {
        b.disabled = true;
        b.textContent = "Без звук";
      }
    });
  }
  $$("[data-sound]").forEach(b => b.addEventListener("click", () => {
    sound = !sound;
    renderSound();
    if (!sound && synth) synth.cancel();
    if (sound && synth && !bulgarianVoice()) {
      setStatus("Озвучаването е включено. Ако устройството няма български глас, звукът зависи от системните настройки.");
    } else setStatus(sound ? "Озвучаването на отговорите е включено." : "Озвучаването е изключено.");
  }));

  function setListening(on) {
    listening = on;
    $$("[data-mic]").forEach(b => {
      b.classList.toggle("listening", on);
      b.setAttribute("aria-pressed", String(on));
    });
  }

  function startListening(source) {
    if (!Recognition) {
      setStatus("Гласовото въвеждане не се поддържа тук. Напиши съобщението си.");
      const form = source && source.closest(".drawer") ? $(".chat-form",drawer) : $("#concierge .chat-form");
      $("input",form).focus();
      return;
    }
    if (listening && recognition) { recognition.stop(); return; }
    if (busy) { P.toast("Изчакай отговора на BgGPT."); return; }
    if (synth) synth.cancel();
    try {
      recognition = new Recognition();
      recognition.lang = "bg-BG";
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      let finalText = "";
      recognition.onstart = () => { setListening(true); setStatus("Слушам… Говори на български."); };
      recognition.onresult = e => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) finalText += t;
          else interim += t;
        }
        setStatus(finalText || interim || "Слушам…");
      };
      recognition.onerror = e => {
        const denied = e.error === "not-allowed" || e.error === "service-not-allowed";
        setStatus(denied ? "Няма достъп до микрофона. Можеш да напишеш съобщението си." :
          e.error === "no-speech" ? "Не чух реч. Опитай отново или напиши съобщение." :
          "Гласовото въвеждане прекъсна. Можеш да продължиш с текст.");
        setListening(false);
      };
      recognition.onend = () => {
        setListening(false);
        if (finalText.trim()) {
          setStatus("Натисни сферата и говори на български.");
          ask(finalText.trim());
        }
      };
      recognition.start();
    } catch (_) {
      setListening(false);
      setStatus("Микрофонът не може да стартира. Напиши съобщението си.");
    }
  }
  $$("[data-mic]").forEach(b => b.addEventListener("click", () => startListening(b)));
  if (!Recognition) setStatus("Напиши съобщение — този браузър не поддържа гласово въвеждане.");

  function cleanReply(text) {
    text = String(text).replace(/D[eе]ян/g, "Деян").replace(/De[йя]an/g, "Деян");
    return String(text).replace(/\*\*(.*?)\*\*/g,"$1").replace(/^#+\s*/gm,"").trim();
  }

  async function ask(raw) {
    const text = String(raw || "").trim().slice(0,500);
    if (!text) return;
    if (busy) { P.toast("Изчакай отговора на BgGPT."); return; }
    busy = true;
    $$("[data-chat-form]").forEach(f => {
      $("input",f).value = "";
      $("button[type=submit]",f).disabled = true;
    });
    add("user",text);
    let action = "";
    try { action = execute(text); }
    catch (err) { console.error(err); }
    if (action) add("action","↳ " + action);

    history.push({role:"user",content:text});
    const typing = add("typing","");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),30000);
    let reply, live = false;
    try {
      const res = await fetch(API,{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify(buildPayload(text,action)),
        signal:controller.signal
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) throw new Error("HTTP " + res.status);
      reply = cleanReply(data.reply);
      live = true;
    } catch (_) {
      reply = fallback(text,action);
    } finally {
      clearTimeout(timer);
    }
    typing.remove();
    add("ai",reply,live ? "BgGPT · AI консиерж" : "Локален отговор · връзката с BgGPT е недостъпна");
    if (live) history.push({role:"assistant",content:reply});
    else history.pop();
    busy = false;
    $$("[data-chat-form] button[type=submit]").forEach(b => b.disabled = false);
    speak(reply);
  }

  const chips = [
    "Покажи GEO рентгена",
    "Изчисли ипотека за 120 000 €",
    "Превключи на хотел",
    "Подготви заявка за оглед",
    "На коя страница съм?"
  ];
  $$("[data-chips]").forEach(box => {
    chips.forEach(label => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.addEventListener("click", () => ask(label));
      box.appendChild(b);
    });
  });
  $$("[data-chat-form]").forEach(f => f.addEventListener("submit", e => {
    e.preventDefault();
    ask($("input",f).value);
  }));

  function updateContext() {
    $("#drawer-context").textContent = (P.state.mode === "xray" ? "AI рентген" : "За хора") +
      " · " + P.scenes[P.state.scene].title;
  }
  document.addEventListener("portal:change",updateContext);

  add("ai","Здравей! Аз съм BgGPT, AI консиержът на „Портал 2027“ на Деян Динев. Познавам HomeTed Real Estates и Кристиян Узунски. Попитай ме нещо или ми дай команда — ще изпълня действието тук, на страницата.");
  renderSound();
  updateContext();
  window.PortalConcierge = {ask,speak,buildPayload,parseCalculator};
})();
