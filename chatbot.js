/* FASTEK — chatbot de démonstration (FAQ + capture de lead vers WhatsApp)
   Aucun serveur ni clé API : tout tourne dans le navigateur. */
(function () {
  "use strict";

  var WA = "https://wa.me/message/HUZMBTZ54Y5GD1";
  var MAIL = "tgldivin@gmail.com";
  var API_URL = "/.netlify/functions/chat";
  var history = []; // {role, content} envoyé à l'IA

  /* ---------- Textes d'interface ---------- */
  var UI = {
    fr: {
      title: "Assistant FASTEK",
      status: "Assistant IA · 24h/24",
      placeholder: "Écrivez votre question…",
      send: "Envoyer",
      open: "Ouvrir le chat",
      close: "Fermer le chat",
      note: "Assistant IA FASTEK · peut se tromper, confirmez sur WhatsApp",
      welcome: "Bonjour 👋 Je suis l'assistant FASTEK. Posez-moi vos questions sur nos services, nos prix ou nos projets.",
      chips: ["Vos services", "Combien ça coûte ?", "Demander un devis", "Avoir ce chatbot"],
      askName: "Avec plaisir ! Quel est votre nom ?",
      askNeed: function (n) { return "Enchanté " + n + ". Décrivez en quelques mots votre besoin."; },
      leadDone: "Merci ! Votre message est prêt. Appuyez sur le bouton pour l'envoyer à FASTEK sur WhatsApp.",
      leadBtn: "Envoyer sur WhatsApp",
      leadPrefix: "Bonjour FASTEK, je suis ",
      fallback: "Je n'ai pas bien compris, mais un humain peut vous répondre rapidement sur WhatsApp. Vous pouvez aussi essayer l'un de ces sujets :",
      fallbackBtn: "Écrire sur WhatsApp"
    },
    en: {
      title: "FASTEK Assistant",
      status: "AI assistant · 24/7",
      placeholder: "Type your question…",
      send: "Send",
      open: "Open chat",
      close: "Close chat",
      note: "FASTEK AI assistant · may make mistakes, confirm on WhatsApp",
      welcome: "Hello 👋 I'm the FASTEK assistant. Ask me about our services, pricing or projects.",
      chips: ["Your services", "How much does it cost?", "Request a quote", "Get this chatbot"],
      askName: "Happy to help! What's your name?",
      askNeed: function (n) { return "Nice to meet you, " + n + ". Briefly describe what you need."; },
      leadDone: "Thanks! Your message is ready. Tap the button to send it to FASTEK on WhatsApp.",
      leadBtn: "Send on WhatsApp",
      leadPrefix: "Hello FASTEK, I'm ",
      fallback: "I didn't quite get that, but a human can reply quickly on WhatsApp. You can also try one of these topics:",
      fallbackBtn: "Write on WhatsApp"
    }
  };

  /* ---------- Base de connaissances ----------
     keys : mots-clés FR + EN (sans accents, minuscules)
     a    : réponse par langue */
  var KB = [
    {
      id: "hello",
      keys: ["bonjour", "salut", "bonsoir", "coucou", "hello", "hi ", "hey"],
      a: {
        fr: "Bonjour ! Comment puis-je vous aider ? Je peux vous parler de nos services, de nos prix ou de nos projets.",
        en: "Hello! How can I help? I can tell you about our services, pricing or projects."
      }
    },
    {
      id: "services",
      keys: ["service", "offre", "propose", "que faites", "que faites-vous", "what do you", "offer", "do you do"],
      a: {
        fr: "FASTEK conçoit sur mesure :\n• Sites web et vitrines\n• E-commerce\n• Applications Android\n• Logiciels desktop\n• Automatisation et solutions IA",
        en: "FASTEK builds custom:\n• Websites and showcase sites\n• E-commerce\n• Android apps\n• Desktop software\n• Automation and AI solutions"
      }
    },
    {
      id: "website",
      keys: ["site web", "site vitrine", "vitrine", "landing", "website", "web site", "page web"],
      a: {
        fr: "Nous créons des sites vitrines modernes, rapides et adaptés au mobile, avec vos couleurs, votre logo et un bouton de contact WhatsApp.",
        en: "We build modern, fast, mobile-friendly showcase sites with your colors, your logo and a WhatsApp contact button."
      }
    },
    {
      id: "android",
      keys: ["android", "application", "appli", "mobile app", "app mobile", "kotlin", " app "],
      a: {
        fr: "Nous développons des applications Android natives (Kotlin), y compris avec assistant IA intégré.",
        en: "We develop native Android apps (Kotlin), including apps with a built-in AI assistant."
      }
    },
    {
      id: "ecommerce",
      keys: ["e-commerce", "ecommerce", "boutique", "vendre en ligne", "online store", "shop", "store"],
      a: {
        fr: "Oui, nous pouvons réaliser votre boutique en ligne : catalogue, panier et prise de commande, selon votre besoin.",
        en: "Yes, we can build your online store: catalog, cart and ordering, depending on your needs."
      }
    },
    {
      id: "automation",
      keys: ["automatis", "automation", " ia ", "intelligence", "chatbot", " bot ", "desktop", "logiciel sur mesure", " ai "],
      a: {
        fr: "Nous construisons des logiciels desktop et des outils d'automatisation (chatbots, assistants IA, traitement de données) pour gagner du temps.",
        en: "We build desktop software and automation tools (chatbots, AI assistants, data processing) to save you time."
      }
    },
    {
      id: "price",
      keys: ["prix", "tarif", "cout", "combien", "budget", "cher", "price", "cost", "how much", "pricing", "fcfa"],
      a: {
        fr: "Nos tarifs démarrent bas : un site vitrine dès 80 000 FCFA. Le prix final dépend du projet, et nous restons ouverts à la discussion selon votre budget. Voulez-vous un devis ?",
        en: "Our pricing starts low: a showcase site from 80,000 FCFA. The final price depends on the project, and we are open to discussing it based on your budget. Want a quote?"
      }
    },
    {
      id: "delay",
      keys: ["delai", "combien de temps", "livraison", "duree", "rapide", "how long", "delivery", "deadline", "timeline"],
      a: {
        fr: "Le délai dépend de la taille du projet. Il est précisé dans le devis, avant tout engagement.",
        en: "The timeline depends on the size of the project. It is stated in the quote, before any commitment."
      }
    },
    {
      id: "projects",
      keys: ["projet", "portfolio", "realisation", "exemple", "tgld", "elite", "cours", "project", "example", "course", "logiciel"],
      a: {
        fr: "Parmi nos projets : TGLD Élite (plateforme d'apprentissage), des assistants IA Android et des outils de productivité. Retrouvez la section « Projets » plus haut sur cette page.",
        en: "Our projects include TGLD Elite (learning platform), Android AI assistants and productivity tools. See the \"Projects\" section higher up on this page."
      }
    },
    {
      id: "contact",
      keys: ["contact", "whatsapp", "email", "mail", "telephone", "numero", "joindre", "facebook", "phone", "reach"],
      a: {
        fr: "Le plus rapide : WhatsApp au +229 01 64 40 94 45.\nEmail : " + MAIL,
        en: "Fastest way: WhatsApp at +229 01 64 40 94 45.\nEmail: " + MAIL
      },
      cta: true
    },
    {
      id: "where",
      keys: ["ou etes", "ou se trouve", "benin", "afrique", "pays", "where are", "located", "country", "location"],
      a: {
        fr: "FASTEK travaille depuis le Bénin et accompagne aussi des clients à distance, au-delà.",
        en: "FASTEK works from Benin and also supports clients remotely, beyond."
      }
    },
    {
      id: "demo",
      keys: ["ce chatbot", "meme chatbot", "ce bot", "avoir ce", "this chatbot", "this bot", "get this", "same chatbot", "pour mon site", "for my site"],
      a: {
        fr: "Ce chatbot est une démo : on l'entraîne sur VOTRE activité (services, prix, FAQ), on l'habille aux couleurs de votre marque et on l'installe sur votre site, avec capture de contacts vers WhatsApp. Dites « devis » pour démarrer.",
        en: "This chatbot is a demo: we train it on YOUR business (services, prices, FAQ), match your brand colors and install it on your site, with lead capture to WhatsApp. Say \"quote\" to get started."
      }
    },
    {
      id: "thanks",
      keys: ["merci", "thanks", "thank you"],
      a: {
        fr: "Avec plaisir ! N'hésitez pas si vous avez d'autres questions.",
        en: "You're welcome! Feel free to ask anything else."
      }
    }
  ];

  var QUOTE_KEYS = ["devis", "commander", "demander un devis", "quote", "order", "estimate", "hire"];

  /* ---------- Utilitaires ---------- */
  function norm(s) {
    return (" " + s + " ").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }
  function lang() {
    return document.documentElement.lang === "en" ? "en" : "fr";
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function findIntent(text) {
    var t = norm(text);
    var i, k, best = null, bestScore = 0;
    for (i = 0; i < QUOTE_KEYS.length; i++) {
      if (t.indexOf(QUOTE_KEYS[i]) !== -1) return { quote: true };
    }
    for (i = 0; i < KB.length; i++) {
      var score = 0;
      for (k = 0; k < KB[i].keys.length; k++) {
        if (t.indexOf(KB[i].keys[k]) !== -1) score += KB[i].keys[k].length;
      }
      if (score > bestScore) { bestScore = score; best = KB[i]; }
    }
    return best ? { entry: best } : null;
  }

  /* ---------- Construction du widget ---------- */
  var launcher = el("button", "fcb-launcher");
  launcher.type = "button";
  launcher.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.6-.8L3 21l1.9-5.4A8.4 8.4 0 1 1 21 11.5z"/></svg>';
  var badge = el("span", "fcb-badge");
  launcher.appendChild(badge);

  var panel = el("div", "fcb-panel");
  panel.setAttribute("role", "dialog");

  var head = el("div", "fcb-head");
  var avatar = el("div", "fcb-avatar", "F");
  var titleBox = el("div", "fcb-title");
  var titleEl = el("strong");
  var statusEl = el("span");
  titleBox.appendChild(titleEl);
  titleBox.appendChild(statusEl);
  var closeBtn = el("button", "fcb-close", "×");
  closeBtn.type = "button";
  head.appendChild(avatar);
  head.appendChild(titleBox);
  head.appendChild(closeBtn);

  var body = el("div", "fcb-body");
  body.setAttribute("aria-live", "polite");
  var chipsBox = el("div", "fcb-chips");

  var form = el("form", "fcb-form");
  var input = el("input", "fcb-input");
  input.type = "text";
  input.autocomplete = "off";
  input.maxLength = 300;
  var sendBtn = el("button", "fcb-send");
  sendBtn.type = "submit";
  form.appendChild(input);
  form.appendChild(sendBtn);
  var noteEl = el("div", "fcb-note");

  panel.appendChild(head);
  panel.appendChild(body);
  panel.appendChild(chipsBox);
  panel.appendChild(form);
  panel.appendChild(noteEl);

  document.body.appendChild(panel);
  document.body.appendChild(launcher);

  /* ---------- État ---------- */
  var state = { step: null, name: "" };
  var started = false;

  function applyLabels() {
    var u = UI[lang()];
    titleEl.textContent = u.title;
    statusEl.textContent = u.status;
    input.placeholder = u.placeholder;
    sendBtn.textContent = u.send;
    noteEl.textContent = u.note;
    launcher.setAttribute("aria-label", u.open);
    closeBtn.setAttribute("aria-label", u.close);
    panel.setAttribute("aria-label", u.title);
  }

  function renderChips(list) {
    chipsBox.textContent = "";
    list.forEach(function (label) {
      var c = el("button", "fcb-chip", label);
      c.type = "button";
      c.addEventListener("click", function () { handleUser(label); });
      chipsBox.appendChild(c);
    });
  }

  function scrollDown() { body.scrollTop = body.scrollHeight; }

  function addMsg(text, who) {
    var m = el("div", "fcb-msg " + who, text);
    body.appendChild(m);
    scrollDown();
    return m;
  }

  function addWaLink(label, text) {
    var m = el("div", "fcb-msg bot");
    var a = el("a", "fcb-cta", label);
    a.href = WA + (text ? "?text=" + encodeURIComponent(text) : "");
    a.target = "_blank";
    a.rel = "noopener";
    m.appendChild(a);
    body.appendChild(m);
    scrollDown();
  }

  function botReply(fn) {
    var typing = el("div", "fcb-msg bot");
    var dots = el("span", "fcb-typing");
    dots.innerHTML = "<i></i><i></i><i></i>";
    typing.appendChild(dots);
    body.appendChild(typing);
    scrollDown();
    setTimeout(function () {
      body.removeChild(typing);
      fn();
      scrollDown();
    }, 550);
  }

  /* ---------- Conversation ---------- */
  function handleUser(text) {
    text = text.trim();
    if (!text) return;
    var l = lang(), u = UI[l];
    addMsg(text, "user");
    input.value = "";

    if (state.step === "name") {
      state.name = text.slice(0, 60);
      state.step = "need";
      botReply(function () { addMsg(u.askNeed(state.name), "bot"); });
      return;
    }
    if (state.step === "need") {
      var need = text;
      var msg = u.leadPrefix + state.name + ". " + need;
      state.step = null;
      botReply(function () {
        addMsg(u.leadDone, "bot");
        addWaLink(u.leadBtn, msg);
      });
      return;
    }

    var t = norm(text), q;
    for (q = 0; q < QUOTE_KEYS.length; q++) {
      if (t.indexOf(QUOTE_KEYS[q]) !== -1) {
        state.step = "name";
        botReply(function () { addMsg(u.askName, "bot"); });
        return;
      }
    }

    askAI(text, l, u);
  }

  function showWa(u) { addWaLink(u.fallbackBtn, ""); }

  function ruleReply(text, l, u) {
    var hit = findIntent(text);
    if (hit && hit.entry) {
      addMsg(hit.entry.a[l], "bot");
      history.push({ role: "assistant", content: hit.entry.a[l] });
      if (hit.entry.cta) showWa(u);
      return;
    }
    addMsg(u.fallback, "bot");
    showWa(u);
  }

  function askAI(text, l, u) {
    history.push({ role: "user", content: text });
    var typing = el("div", "fcb-msg bot");
    var dots = el("span", "fcb-typing");
    dots.innerHTML = "<i></i><i></i><i></i>";
    typing.appendChild(dots);
    body.appendChild(typing);
    scrollDown();
    busy(true);

    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);

    fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history.slice(-8) }),
      signal: ctrl ? ctrl.signal : undefined
    })
      .then(function (r) {
        if (!r.ok) throw new Error("http " + r.status);
        return r.json();
      })
      .then(function (d) {
        if (!d || !d.reply) throw new Error("empty");
        var reply = String(d.reply);
        var wa = reply.indexOf("[WHATSAPP]") !== -1;
        reply = reply.replace(/\[WHATSAPP\]/g, "").trim();
        body.removeChild(typing);
        addMsg(reply, "bot");
        history.push({ role: "assistant", content: reply });
        if (wa) showWa(u);
      })
      .catch(function () {
        if (typing.parentNode) body.removeChild(typing);
        ruleReply(text, l, u);
      })
      .then(function () {
        clearTimeout(timer);
        busy(false);
        scrollDown();
      });
  }

  function busy(on) {
    sendBtn.disabled = on;
    input.disabled = on;
    if (!on) input.focus();
  }

  function start() {
    if (started) return;
    started = true;
    var u = UI[lang()];
    addMsg(u.welcome, "bot");
    renderChips(u.chips);
  }

  function toggle(open) {
    var willOpen = open != null ? open : !panel.classList.contains("open");
    panel.classList.toggle("open", willOpen);
    if (willOpen) {
      badge.style.display = "none";
      start();
      setTimeout(function () { input.focus(); }, 50);
    }
  }

  launcher.addEventListener("click", function () { toggle(); });
  closeBtn.addEventListener("click", function () { toggle(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && panel.classList.contains("open")) toggle(false);
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    handleUser(input.value);
  });

  /* Suit le sélecteur FR/EN du site */
  applyLabels();
  new MutationObserver(function () {
    applyLabels();
    if (started && body.children.length <= 1) {
      body.textContent = "";
      started = false;
      start();
    } else if (started) {
      renderChips(UI[lang()].chips);
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
})();
