/* ============================================================
   TGLD ELITE — FASTEK
   Moteur du site : routing, progression (localStorage),
   verrouillage séquentiel, éditeurs de code, validations,
   quiz, langue d'interface (i18n.js). Aucune dépendance externe.
   ============================================================ */

(function(){
  "use strict";

  var COURSE = window.TGLD_COURSE;
  var STORAGE_KEY = (COURSE && COURSE.meta && COURSE.meta.storageKey) || "tgld_elite_web_v2";
  var NOTIONS = (COURSE && Array.isArray(COURSE.notions)) ? COURSE.notions : [];
  var MODULES = (COURSE && Array.isArray(COURSE.modules)) ? COURSE.modules : [];

  // Nouveau parcours : toutes les notions exigent une réalisation/pratique
  // et un quiz réussi avant de débloquer la suivante.
  var OPTIONAL_MISSION_MODULE_ID = -1;

  var moduleById = {};
  MODULES.forEach(function(m){ moduleById[m.id] = m; });

  var notionIndexById = {};
  NOTIONS.forEach(function(n, i){ notionIndexById[n.id] = i; });

  // ---------- I18N (interface uniquement — pas le contenu du cours) ----------

  var LANG_KEY = "tgld_elite_lang";
  var STRINGS = window.TGLD_I18N || { fr: {}, en: {} };

  function loadLang(){
    try{
      var saved = localStorage.getItem(LANG_KEY);
      if(saved && STRINGS[saved]) return saved;
    }catch(e){}
    return "fr";
  }

  var currentLang = loadLang();

  function saveLang(lang){
    try{ localStorage.setItem(LANG_KEY, lang); }catch(e){}
  }

  function tr(key, vars){
    var dict = STRINGS[currentLang] || STRINGS.fr || {};
    var str = (dict[key] !== undefined) ? dict[key]
      : ((STRINGS.fr && STRINGS.fr[key] !== undefined) ? STRINGS.fr[key] : key);
    if(vars){
      Object.keys(vars).forEach(function(k){
        str = str.split("{" + k + "}").join(vars[k]);
      });
    }
    return str;
  }

  // Contenu pédagogique bilingue : une valeur peut être une string (FR only)
  // ou un objet { fr: "...", en: "..." }. ct() choisit selon la langue active.
  function ct(val){
    if(val == null) return "";
    if(typeof val === "object" && !Array.isArray(val)){
      return val[currentLang] || val.fr || val.en || "";
    }
    return String(val);
  }

  function ctList(arr){
    if(!arr || !arr.length) return [];
    return arr.map(function(item){ return ct(item); });
  }

  // ---------- PROGRESSION (localStorage) ----------


  function defaultProgress(){
    return { notions: {}, updatedAt: null };
  }

  function loadProgress(){
    try{
      var raw = localStorage.getItem(STORAGE_KEY);
      if(!raw) return defaultProgress();
      var parsed = JSON.parse(raw);
      if(!parsed || typeof parsed !== "object" || !parsed.notions) return defaultProgress();
      return parsed;
    }catch(e){
      console.warn("TGLD Élite : progression illisible, réinitialisation.", e);
      return defaultProgress();
    }
  }

  var progress = loadProgress();

  function saveProgress(){
    progress.updatedAt = new Date().toISOString();
    try{
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    }catch(e){
      console.warn("TGLD Élite : impossible de sauvegarder la progression.", e);
      toast(tr("storage_error_toast"), "error");
    }
  }

  function getNotionProgress(id){
    if(!progress.notions[id]){
      progress.notions[id] = { status: "locked", draft: {}, quizAnswers: [], quizChecked: false };
    }
    return progress.notions[id];
  }

  function isDone(id){
    var p = progress.notions[id];
    return !!p && p.status === "done";
  }

  function notionState(id){
    var idx = notionIndexById[id];
    if(isDone(id)) return "done";
    if(idx === 0) return "available_or_current";
    var prevId = NOTIONS[idx - 1].id;
    if(isDone(prevId)) return "available_or_current";
    return "locked";
  }

  function isUnlocked(id){
    var s = notionState(id);
    return s === "done" || s === "available_or_current";
  }

  function totalDone(){
    var count = 0;
    NOTIONS.forEach(function(n){ if(isDone(n.id)) count++; });
    return count;
  }

  function moduleDone(moduleId){
    var count = 0, total = 0;
    NOTIONS.forEach(function(n){
      if(n.module === moduleId){ total++; if(isDone(n.id)) count++; }
    });
    return { done: count, total: total };
  }

  function resetProgress(){
    progress = defaultProgress();
    saveProgress();
  }

  // ---------- UTILITAIRES ----------

  function el(tag, attrs, children){
    var node = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function(k){
      var v = attrs[k];
      if(v === null || v === undefined) return;
      if(k === "class") node.className = v;
      else if(k === "html") node.innerHTML = v;
      else if(k.indexOf("on") === 0 && typeof v === "function") node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v);
    });
    (children || []).forEach(function(c){
      if(c === null || c === undefined) return;
      if(typeof c === "string") node.appendChild(document.createTextNode(c));
      else node.appendChild(c);
    });
    return node;
  }

  function escapeHtml(str){
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function toast(message, type){
    var container = document.getElementById("toast-container");
    var node = document.createElement("div");
    node.className = "toast" + (type ? " " + type : "");
    node.textContent = message;
    container.appendChild(node);
    setTimeout(function(){
      node.style.opacity = "0";
      node.style.transition = "opacity 0.3s ease";
      setTimeout(function(){ node.remove(); }, 300);
    }, 3200);
  }

  function buildRegex(check){
    try{
      return new RegExp(check.re, check.flags || "");
    }catch(e){
      console.error("Regex invalide dans une notion :", check, e);
      return null;
    }
  }

  // ---------- ROUTING ----------

  function currentRoute(){
    var hash = window.location.hash || "#/";
    var m = hash.match(/^#\/notion\/(\d+)/);
    if(m) return { name: "notion", id: parseInt(m[1], 10) };
    return { name: "home" };
  }

  window.addEventListener("hashchange", render);

  // ---------- LANGUE ----------

  function applyStaticI18n(){
    var menuBtn = document.getElementById("btn-menu");
    if(menuBtn) menuBtn.setAttribute("aria-label", tr("aria_open_nav"));
    var sidebar = document.getElementById("sidebar");
    if(sidebar) sidebar.setAttribute("aria-label", tr("aria_sidebar"));
    var langSwitch = document.getElementById("lang-switch");
    if(langSwitch) langSwitch.setAttribute("aria-label", tr("aria_lang_switch"));
  }

  function initLangSwitch(){
    var langSwitch = document.getElementById("lang-switch");
    if(!langSwitch) return;
    langSwitch.value = currentLang;
    langSwitch.addEventListener("change", function(){
      currentLang = STRINGS[langSwitch.value] ? langSwitch.value : "fr";
      saveLang(currentLang);
      applyStaticI18n();
      render();
    });
  }

  // ---------- SIDEBAR ----------

  function renderSidebar(activeId){
    var host = document.getElementById("sidebar-content");
    host.innerHTML = "";

    MODULES.forEach(function(mod){
      var modNotions = NOTIONS.filter(function(n){ return n.module === mod.id; });
      var stats = moduleDone(mod.id);
      var containsActive = modNotions.some(function(n){ return n.id === activeId; });

      var wrap = el("div", { class: "sb-module" + (containsActive ? " open" : "") });

      var btn = el("button", { class: "sb-module-btn", type: "button" }, [
        el("span", { class: "sb-module-dot", style: "--mod-color:" + mod.color }),
        el("span", { class: "sb-module-name" }, [mod.icon + " " + ct(mod.name)]),
        el("span", { class: "sb-module-count" }, [stats.done + "/" + stats.total]),
        el("span", { class: "sb-module-caret" }, ["▸"])
      ]);
      btn.style.setProperty("--mod-color", mod.color);
      btn.addEventListener("click", function(){
        wrap.classList.toggle("open");
      });
      wrap.appendChild(btn);

      var list = el("ul", { class: "sb-notions" });
      modNotions.forEach(function(n){
        var state = notionState(n.id);
        var isActive = n.id === activeId;
        var locked = state === "locked";
        var li = el("li", {});
        var icon = "○";
        var stateClass = "";
        if(state === "done"){ icon = "✓"; stateClass = "done"; }
        else if(locked){ icon = "🔒"; stateClass = "locked"; }
        else if(isActive){ icon = "●"; stateClass = "current"; }
        else { icon = "○"; stateClass = "current"; }

        var b = el("button", {
          class: "sb-notion" + (isActive ? " active" : "") + (locked ? " locked" : "") + (stateClass ? " " + stateClass : ""),
          type: "button",
          "aria-current": isActive ? "page" : null
        }, [
          el("span", { class: "state-icon" }, [icon]),
          el("span", {}, [ct(n.title)])
        ]);
        if(!locked){
          b.addEventListener("click", function(){
            window.location.hash = "#/notion/" + n.id;
            closeMobileSidebar();
          });
        }
        li.appendChild(b);
        list.appendChild(li);
      });
      wrap.appendChild(list);
      host.appendChild(wrap);
    });
  }

  function updateHeaderProgress(){
    var done = totalDone();
    var total = NOTIONS.length;
    var pct = total ? Math.round((done / total) * 100) : 0;
    document.getElementById("global-progress-fill").style.width = pct + "%";
    document.getElementById("global-progress-label").textContent = pct + "%";
  }

  // ---------- MOBILE SIDEBAR ----------

  function openMobileSidebar(){
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebar-overlay").classList.add("show");
  }
  function closeMobileSidebar(){
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebar-overlay").classList.remove("show");
  }
  document.getElementById("btn-menu").addEventListener("click", openMobileSidebar);
  document.getElementById("sidebar-overlay").addEventListener("click", closeMobileSidebar);

  // ---------- RENDER: HOME ----------

  function renderHome(){
    var main = document.getElementById("main");
    main.innerHTML = "";

    var done = totalDone();
    var total = NOTIONS.length;

    var hero = el("section", { class: "hero" }, [
      el("div", { class: "hero-eyebrow" }, [tr("hero_eyebrow")]),
      el("h1", {}, [tr("hero_title")]),
      el("p", { class: "lead" }, [tr("hero_lead")]),
      el("div", { class: "method-row" }, [
        methodStep(tr("method_comprendre")), arrow(), methodStep(tr("method_pratiquer")), arrow(),
        methodStep(tr("method_verifier")), arrow(), methodStep(tr("method_quiz")), arrow(),
        methodStep(tr("method_valider")), arrow(), methodStep(tr("method_debloquer"))
      ]),
      el("div", { class: "home-stats" }, [
        stat(done + " / " + total, tr("stat_notions_validees")),
        stat(MODULES.length, tr("stat_modules")),
        stat(Math.round((done/total)*100) + "%", tr("stat_progression"))
      ])
    ]);
    main.appendChild(hero);

    var grid = el("div", { class: "module-grid" });
    MODULES.forEach(function(mod){
      var stats = moduleDone(mod.id);
      var pct = stats.total ? Math.round((stats.done / stats.total) * 100) : 0;
      var firstNotion = NOTIONS.find(function(n){ return n.module === mod.id; });
      var ctaLabel = !stats.total ? tr("module_cta_empty")
        : stats.done === 0 ? tr("module_cta_start")
        : stats.done === stats.total ? tr("module_cta_done") : tr("module_cta_continue");
      var card = el("button", { class: "module-card", type: "button", style: "--mod-color:" + mod.color }, [
        el("div", { class: "module-card-top" }, [
          el("span", { class: "module-card-icon" }, [mod.icon]),
          el("span", { class: "m-count" }, [stats.done + "/" + stats.total])
        ]),
        el("h3", {}, [ct(mod.name)]),
        el("div", { class: "module-card-progress-track" }, [
          el("div", { class: "module-card-progress-fill", style: "width:" + pct + "%; --mod-color:" + mod.color })
        ]),
        el("div", { class: "module-card-cta" }, [ctaLabel])
      ]);
      card.style.setProperty("--mod-color", mod.color);
      card.addEventListener("click", function(){
        // Va à la première notion non verrouillée du module, sinon la première.
        var target = NOTIONS.find(function(n){ return n.module === mod.id && isUnlocked(n.id) && !isDone(n.id); });
        if(!target) target = firstNotion;
        if(!target){
          toast(tr("module_empty_toast"), "error");
          return;
        }
        window.location.hash = "#/notion/" + target.id;
      });
      grid.appendChild(card);
    });
    main.appendChild(grid);

    var resetRow = el("div", { class: "reset-row" }, [
      el("button", { class: "btn btn-ghost btn-danger-ghost btn-sm", type: "button", onclick: function(){
        if(confirm(tr("reset_confirm"))){
          resetProgress();
          renderSidebar();
          updateHeaderProgress();
          renderHome();
          toast(tr("reset_toast"), "success");
        }
      } }, [tr("reset_btn")])
    ]);
    main.appendChild(resetRow);

    main.focus();
  }

  function methodStep(label){ return el("span", { class: "method-step" }, [label]); }
  function arrow(){ return el("span", { class: "method-arrow" }, ["→"]); }
  function stat(num, label){
    return el("div", { class: "stat" }, [
      el("div", { class: "stat-num" }, [String(num)]),
      el("div", { class: "stat-label" }, [label])
    ]);
  }

  // ---------- RENDER: NOTION (LOCKED) ----------

  function renderLocked(notion){
    var main = document.getElementById("main");
    main.innerHTML = "";
    main.appendChild(el("div", { class: "container" }, [
      el("div", { class: "locked-panel" }, [
        el("span", { class: "lock-emoji" }, ["🔒"]),
        el("h2", {}, [tr("locked_title")]),
        el("p", {}, [tr("locked_text")]),
        el("button", { class: "btn btn-primary", type: "button", onclick: function(){ window.location.hash = "#/"; } }, [tr("locked_back")])
      ])
    ]));
    main.focus();
  }

  // ---------- RENDER: NOTION ----------

  function renderNotion(notion){
    var main = document.getElementById("main");
    main.innerHTML = "";
    var mod = moduleById[notion.module];
    var np = getNotionProgress(notion.id);
    if(!np.draft) np.draft = {};

    var container = el("div", { class: "container" });

    // Crumb
    container.appendChild(el("div", { class: "crumb" }, [
      el("span", { class: "module-pill", style: "--mod-color:" + mod.color }, [
        el("span", { class: "dot" }), ct(mod.name)
      ]),
      el("span", {}, [tr("crumb_notion", { i: notionIndexById[notion.id] + 1, total: NOTIONS.length })])
    ]));

    container.appendChild(el("div", { class: "notion-header" }, [
      el("h1", {}, [ct(notion.title)])
    ]));

    // Card: Objectif
    container.appendChild(el("div", { class: "card" }, [
      el("h2", {}, [el("span", { class: "card-icon" }, ["🎯"]), tr("card_objectif")]),
      el("p", { class: "objectif-text" }, [ct(notion.objectif)])
    ]));

    // Card: Comprendre
    container.appendChild(el("div", { class: "card" }, [
      el("h2", {}, [el("span", { class: "card-icon" }, ["📖"]), tr("card_comprendre")]),
      el("p", {}, [ct(notion.comprendre)]),
      notion.points && notion.points.length ? el("ul", { class: "points-list" },
        ctList(notion.points).map(function(pt){ return el("li", {}, [pt]); })
      ) : null
    ]));

    // Card: Exemple
    if(notion.exemple){
      container.appendChild(el("div", { class: "card" }, [
        el("h2", {}, [el("span", { class: "card-icon" }, ["💡"]), tr("card_exemple")]),
        el("div", { class: "example-block" }, [ct(notion.exemple)])
      ]));
    }

    // Card: Mission + pratique (editor or text)
    var missionCard = el("div", { class: "card" }, [
      el("h2", {}, [el("span", { class: "card-icon" }, ["✏️"]), tr("card_mission")]),
      el("p", { class: "mission-box" }, [ct(notion.mission)])
    ]);
    container.appendChild(missionCard);

    var verifyState = { passed: false };

    if(notion.type === "code"){
      buildCodePractice(missionCard, notion, np, verifyState);
    } else {
      buildTextPractice(missionCard, notion, np, verifyState);
    }

    // Pour le module Histoire du Web, la mission ne bloque pas la validation :
    // seul le quiz compte. Rien de tout cela n'est indiqué à l'écran.
    var missionRequired = notion.module !== OPTIONAL_MISSION_MODULE_ID;

    // Card: Quiz
    var quizState = { correctCount: 0, checked: false };
    var quizCard = el("div", { class: "card" }, [
      el("h2", {}, [el("span", { class: "card-icon" }, ["❓"]), tr("card_quiz")])
    ]);
    buildQuiz(quizCard, notion, np, quizState);
    container.appendChild(quizCard);

    // Card: Validation
    var validateCard = el("div", { class: "card" });
    var validateBtn = el("button", { class: "btn btn-primary", type: "button", disabled: "disabled" }, [tr("validate_btn")]);
    var validateHint = el("p", { style: "font-size:0.85rem;color:var(--text-faint);margin-top:8px;" }, [
      tr("validate_hint")
    ]);
    validateCard.appendChild(el("h2", {}, [el("span", { class: "card-icon" }, ["🔓"]), tr("card_validation")]));
    validateCard.appendChild(validateBtn);
    validateCard.appendChild(validateHint);
    container.appendChild(validateCard);

    function refreshValidateButton(){
      var ready = (missionRequired ? verifyState.passed : true) && quizState.correctCount === notion.quiz.length;
      validateBtn.disabled = !ready;
      validateHint.style.display = ready ? "none" : "block";
    }
    // Expose refresh so sub-builders can call it
    verifyState.onChange = refreshValidateButton;
    quizState.onChange = refreshValidateButton;
    refreshValidateButton();

    validateBtn.addEventListener("click", function(){
      np.status = "done";
      saveProgress();
      renderSidebar(notion.id);
      updateHeaderProgress();
      toast(tr("validate_toast"), "success");
      var idx = notionIndexById[notion.id];
      var next = NOTIONS[idx + 1];
      if(next){
        window.location.hash = "#/notion/" + next.id;
      } else {
        window.location.hash = "#/";
        toast(tr("course_complete_toast"), "success");
      }
    });

    // Nav (précédent / accueil)
    var idx = notionIndexById[notion.id];
    var prev = NOTIONS[idx - 1];
    var navRow = el("div", { class: "notion-nav" }, [
      prev && isUnlocked(prev.id) ?
        el("button", { class: "btn btn-ghost", type: "button", onclick: function(){ window.location.hash = "#/notion/" + prev.id; } }, ["← " + prev.title])
        : el("span", {}),
      el("button", { class: "btn btn-ghost", type: "button", onclick: function(){ window.location.hash = "#/"; } }, [tr("nav_home")])
    ]);
    container.appendChild(navRow);

    main.appendChild(container);
    main.focus();

    if(isDone(notion.id)){
      validateBtn.textContent = tr("validate_btn_done");
      validateBtn.disabled = true;
      validateHint.style.display = "none";
    }
  }

  // ---------- PRATIQUE : CODE (HTML/CSS/JS) ----------

  function buildCodePractice(host, notion, np, verifyState){
    var lang = notion.editor; // "html" | "css" | "js"
    var savedCode = np.draft.code;
    var starter = notion.starter || "";
    var initialCode = (savedCode !== undefined && savedCode !== null) ? savedCode : starter;

    var editorWrap = el("div", { class: "editor-wrap" });

    var textarea = el("textarea", {
      class: "code-editor",
      spellcheck: "false",
      "aria-label": tr("editor_aria", { lang: lang.toUpperCase() })
    });
    textarea.value = initialCode;

    var editorPane = el("div", { class: "editor-pane" }, [
      el("div", { class: "pane-label" }, [lang.toUpperCase()]),
      textarea
    ]);

    var iframe = el("iframe", { class: "preview-frame", title: tr("preview_aria"), sandbox: "allow-scripts" });
    var consoleOut = el("div", { class: "example-block", style: "display:none; max-height:120px; overflow:auto; margin-top:8px;" });

    var previewPane = el("div", { class: "preview-pane" }, [
      el("div", { class: "pane-label" }, [tr("preview_label")]),
      iframe
    ]);

    editorWrap.appendChild(editorPane);
    editorWrap.appendChild(previewPane);
    host.appendChild(editorWrap);
    if(lang === "js"){
      host.appendChild(consoleOut);

      var freeConsole = el("div", { class: "free-console" }, [
        el("div", { class: "pane-label" }, [tr("free_console_label")]),
        el("textarea", { class: "free-console-input", spellcheck: "false", "aria-label": tr("free_console_aria"), placeholder: tr("free_console_placeholder") }),
        el("div", { class: "editor-actions" }, [
          el("button", { class: "btn btn-sm", type: "button" }, [tr("free_console_run")]),
          el("button", { class: "btn btn-sm btn-ghost", type: "button" }, [tr("free_console_clear")])
        ]),
        el("iframe", { class: "free-console-frame", title: tr("free_console_result_aria"), sandbox: "allow-scripts" })
      ]);
      host.appendChild(freeConsole);
      var freeInput = freeConsole.querySelector(".free-console-input");
      var freeFrame = freeConsole.querySelector(".free-console-frame");
      var freeRun = freeConsole.querySelector(".btn");
      var freeClear = freeConsole.querySelectorAll(".btn")[1];
      function runFreeConsole(){
        var code = freeInput.value || "";
        var prefix = tr("console_error_prefix");
        var capture = "<script>(function(){var l=console.log;console.log=function(){var a=[].slice.call(arguments).map(function(x){try{return typeof x==='object'?JSON.stringify(x):String(x)}catch(e){return String(x)}}).join(' ');parent.postMessage({tgldFree:a},'*');l.apply(console,arguments)};window.onerror=function(m){parent.postMessage({tgldFree:" + JSON.stringify(prefix) + "+m},'*')};})();<\/script>";
        freeFrame.srcdoc = "<!doctype html><html><body><script>" + capture + "<\/script><script>" + code.replace(/<\/script/gi,"<\\/script") + "<\/script></body></html>";
      }
      freeRun.addEventListener("click", runFreeConsole);
      freeClear.addEventListener("click", function(){ freeInput.value=""; freeFrame.srcdoc="about:blank"; });
      freeInput.addEventListener("keydown", function(e){ if((e.ctrlKey || e.metaKey) && e.key === "Enter"){ runFreeConsole(); } });
      window.addEventListener("message", function(ev){
        if(ev.data && ev.data.tgldFree !== undefined){
          var line = el("div", { class: "free-console-line" }, [String(ev.data.tgldFree)]);
          freeConsole.appendChild(line);
        }
      });
    }

    var checksHost = el("ul", { class: "check-list" });
    host.appendChild(checksHost);

    var actions = el("div", { class: "editor-actions" }, [
      el("button", { class: "btn btn-sm", type: "button" }, [tr("btn_run")]),
      el("button", { class: "btn btn-sm", type: "button" }, [tr("btn_check")]),
      el("button", { class: "btn btn-sm btn-ghost", type: "button" }, [tr("btn_reset_code")])
    ]);
    host.appendChild(actions);
    var runBtn = actions.children[0], checkBtn = actions.children[1], resetBtn = actions.children[2];

    function buildPreviewDoc(){
      var errPrefix = tr("console_error_prefix");
      var captureScript =
        "<script>(function(){var _l=console.log;console.log=function(){var a=Array.prototype.slice.call(arguments).map(function(x){try{return typeof x==='object'?JSON.stringify(x):String(x);}catch(e){return String(x);}}).join(' ');window.parent.postMessage({tgldLog:a},'*');_l.apply(console,arguments);};window.onerror=function(msg){window.parent.postMessage({tgldLog:" + JSON.stringify(errPrefix) + "+msg},'*');};})();<\\/script>";

      if(lang === "html"){
        return textarea.value;
      }
      if(lang === "css"){
        return "<!DOCTYPE html><html><head><meta charset='utf-8'><style>body{font-family:sans-serif;padding:16px;color:#111;}" +
          textarea.value + "</style></head><body>" + (notion.previewHtml || "") + "</body></html>";
      }
      // js
      return "<!DOCTYPE html><html><head><meta charset='utf-8'>" + captureScript +
        "<style>body{font-family:sans-serif;padding:16px;color:#111;}</style></head><body>" +
        (notion.previewHtml || "") + "<script>\n" + textarea.value + "\n<\/script></body></html>";
    }

    function runPreview(){
      if(lang === "js"){
        consoleOut.style.display = "block";
        consoleOut.textContent = "";
      }
      iframe.srcdoc = buildPreviewDoc();
    }

    window.addEventListener("message", function(ev){
      if(ev.data && ev.data.tgldLog !== undefined && consoleOut.style.display !== "none"){
        consoleOut.textContent += ev.data.tgldLog + "\n";
      }
    });

    function saveDraft(){
      np.draft.code = textarea.value;
      saveProgress();
    }

    textarea.addEventListener("input", function(){
      saveDraft();
    });

    runBtn.addEventListener("click", runPreview);

    function runChecks(silent){
      checksHost.innerHTML = "";
      var allPass = true;
      (notion.validation.checks || []).forEach(function(check){
        var re = buildRegex(check);
        var matched = re ? re.test(textarea.value) : false;
        if(check.invert) matched = !matched;
        if(!matched) allPass = false;
        var item = el("li", { class: "check-item " + (matched ? "pass" : "fail") }, [
          el("span", { class: "check-icon" }, [matched ? "✓" : "✗"]),
          el("span", {}, [ct(check.desc)])
        ]);
        checksHost.appendChild(item);
      });
      verifyState.passed = allPass;
      if(verifyState.onChange) verifyState.onChange();
      if(!silent){
        if(allPass){
          toast(tr("check_pass_toast"), "success");
        } else {
          toast(tr("check_fail_toast"), "error");
        }
      }
    }

    checkBtn.addEventListener("click", function(){
      runPreview();
      runChecks(false);
    });

    resetBtn.addEventListener("click", function(){
      if(!confirm(tr("reset_code_confirm"))) return;
      textarea.value = starter;
      saveDraft();
      checksHost.innerHTML = "";
      verifyState.passed = false;
      if(verifyState.onChange) verifyState.onChange();
      runPreview();
    });

    // Rendu initial
    runPreview();
    if(isDone(notion.id)){
      verifyState.passed = true;
      runChecks(true);
    }
  }

  // ---------- PRATIQUE : TEXTE (notions conceptuelles / production) ----------

  function buildTextPractice(host, notion, np, verifyState){
    var saved = np.draft.answer || "";
    var minLen = notion.validation.minLength || 20;
    var textarea = el("textarea", {
      class: "text-answer",
      placeholder: tr("text_placeholder", { min: minLen }),
      "aria-label": tr("text_aria")
    });
    textarea.value = saved;
    host.appendChild(textarea);

    var meta = el("div", { class: "answer-meta" }, [
      el("span", { class: "word-count" }, [tr("word_count", { n: 0, s: "" })]),
      el("span", {}, [])
    ]);
    host.appendChild(meta);

    var actions = el("div", { class: "editor-actions" }, [
      el("button", { class: "btn btn-sm", type: "button" }, [tr("btn_check_answer")])
    ]);
    host.appendChild(actions);
    var checkBtn = actions.children[0];

    var resultBox = el("div");
    host.appendChild(resultBox);

    function wordCount(){
      return (textarea.value.trim().match(/\S+/g) || []).length;
    }

    function updateCount(){
      var n = wordCount();
      meta.children[0].textContent = tr("word_count", { n: n, s: n > 1 ? "s" : "" });
    }
    updateCount();

    textarea.addEventListener("input", function(){
      updateCount();
      np.draft.answer = textarea.value;
      saveProgress();
    });

    checkBtn.addEventListener("click", function(){
      var wc = wordCount();
      var minLen = notion.validation.minLength || 20;
      var rawRequired = (notion.validation && notion.validation.requiredWords) || [];
      var required = Array.isArray(rawRequired)
        ? (rawRequired.length && typeof rawRequired[0] === "object" ? ctList(rawRequired) : rawRequired)
        : (rawRequired[currentLang] || rawRequired.fr || rawRequired.en || []);
      var lower = textarea.value.toLowerCase();
      var missing = required.filter(function(w){ return lower.indexOf(w.toLowerCase()) === -1; });
      var ok = wc >= minLen && missing.length === 0;

      resultBox.innerHTML = "";
      if(ok){
        resultBox.appendChild(el("div", { class: "result-banner ok" }, [
          tr("text_ok_banner")
        ]));
        toast(tr("text_ok_toast"), "success");
      } else {
        var reasons = [];
        if(wc < minLen) reasons.push(tr("text_too_short", { wc: wc, min: minLen }));
        if(missing.length) reasons.push(tr("text_missing_words", { words: missing.join(", ") }));
        resultBox.appendChild(el("div", { class: "result-banner ko" }, [
          tr("text_ko_banner", { reasons: reasons.join(" ; ") })
        ]));
        toast(tr("text_ko_toast"), "error");
      }
      verifyState.passed = ok;
      if(verifyState.onChange) verifyState.onChange();
    });

    if(isDone(notion.id)){
      verifyState.passed = true;
      resultBox.innerHTML = "";
      resultBox.appendChild(el("div", { class: "result-banner ok" }, [
        tr("text_already_done")
      ]));
    }
  }

  // ---------- QUIZ ----------

  function buildQuiz(host, notion, np, quizState){
    var savedAnswers = np.quizAnswers || [];
    var alreadyDone = isDone(notion.id);
    var perQuestionCorrect = notion.quiz.map(function(){ return false; });

    notion.quiz.forEach(function(q, qi){
      var block = el("div", { class: "quiz-question" });
      block.appendChild(el("div", { class: "quiz-q-text" }, [(qi + 1) + ". " + ct(q.q)]));
      var optsWrap = el("div", { class: "quiz-options" });

      var chosen = savedAnswers[qi];
      var locked = false;

      q.options.forEach(function(opt, oi){
        var label = el("label", { class: "quiz-option" }, [
          el("input", { type: "radio", name: "q" + notion.id + "_" + qi, value: oi }),
          el("span", {}, [ct(opt)])
        ]);
        var radio = label.children[0];
        if(chosen === oi) radio.checked = true;
        radio.addEventListener("change", function(){
          if(locked) return;
          locked = true;
          Array.prototype.forEach.call(optsWrap.querySelectorAll(".quiz-option"), function(o, idx2){
            o.classList.add("disabled");
            if(idx2 === q.correct) o.classList.add("correct");
            else if(idx2 === oi) o.classList.add("wrong");
          });
          var correct = (oi === q.correct);
          perQuestionCorrect[qi] = correct;
          np.quizAnswers = np.quizAnswers || [];
          np.quizAnswers[qi] = oi;
          saveProgress();
          recomputeQuizState();
          if(!correct){
            toast(tr("quiz_wrong_toast"), "error");
          }
        });
        optsWrap.appendChild(label);
      });

      if(chosen !== undefined && chosen !== null){
        locked = true;
        Array.prototype.forEach.call(optsWrap.querySelectorAll(".quiz-option"), function(o, idx2){
          o.classList.add("disabled");
          if(idx2 === q.correct) o.classList.add("correct");
          else if(idx2 === chosen) o.classList.add("wrong");
        });
        perQuestionCorrect[qi] = (chosen === q.correct);
      }

      block.appendChild(optsWrap);
      host.appendChild(block);

      // Bouton pour recommencer cette question si ratée
      var retryBtn = el("button", { class: "btn btn-sm btn-ghost", type: "button", style: "margin-top:6px;" }, [tr("quiz_retry_btn")]);
      retryBtn.addEventListener("click", function(){
        locked = false;
        Array.prototype.forEach.call(optsWrap.querySelectorAll(".quiz-option"), function(o){
          o.classList.remove("disabled", "correct", "wrong");
          o.querySelector("input").checked = false;
        });
        perQuestionCorrect[qi] = false;
        if(np.quizAnswers) np.quizAnswers[qi] = null;
        saveProgress();
        recomputeQuizState();
      });
      block.appendChild(retryBtn);
    });

    function recomputeQuizState(){
      var count = perQuestionCorrect.filter(Boolean).length;
      quizState.correctCount = count;
      if(quizState.onChange) quizState.onChange();
    }
    recomputeQuizState();

    if(alreadyDone){
      quizState.correctCount = notion.quiz.length;
      if(quizState.onChange) quizState.onChange();
    }
  }

  // ---------- MAIN RENDER ----------

  function render(){
    var route = currentRoute();
    if(route.name === "home"){
      renderSidebar(null);
      renderHome();
    } else {
      var notion = NOTIONS.find(function(n){ return n.id === route.id; });
      if(!notion){
        window.location.hash = "#/";
        return;
      }
      renderSidebar(notion.id);
      if(!isUnlocked(notion.id)){
        renderLocked(notion);
      } else {
        renderNotion(notion);
      }
    }
    updateHeaderProgress();
    closeMobileSidebar();
  }

  applyStaticI18n();
  initLangSwitch();
  render();

})();
