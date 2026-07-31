(function () {
  "use strict";

  var STORAGE_KEY = "mes-pensees.board.v1";

  var MECHANISMS = [
    { label: "Rumination", swatch: 8, keywords: ["n arrete pas de penser","tourne en boucle","repense sans arret","boucle dans ma tete","ca tourne en boucle"], phrases: ["disque raye mental","boucle de pensees","rediffusion en continu"] },
    { label: "Besoin de validation", swatch: 7, keywords: ["est ce que c est bien","va penser de moi","vont penser de moi","qu est ce qu on va penser","on va penser quoi"], phrases: ["radar a approbation","quete de validation","sondage interieur d opinion"] },
    { label: "Comparaison", swatch: 5, keywords: ["par rapport a","tout le monde","les autres","plus que moi","moins bien que","mieux que moi","comme les autres"], phrases: ["comparateur interieur","calculateur de rang","juge de comparaison"] },
    { label: "Auto-critique", swatch: 0, keywords: ["nul","nulle","incapable","pas assez bien","je n y arrive pas","je suis mauvais","je suis mauvaise","honte"], phrases: ["juge interieur","critique interne","commentateur severe"] },
    { label: "Perfectionnisme", swatch: 2, keywords: ["parfait","doit etre parfait","jamais satisfait","refaire encore","pas assez bien fait"], phrases: ["exigence de perfection","perfectionniste interieur","inspecteur du travail bien fait"] },
    { label: "Évitement", swatch: 3, keywords: ["je devrais mais","je repousse","flemme","pas envie d affronter","je remets a plus tard","je remets ca"], phrases: ["reflexe d evitement","instinct de fuite","envie de remettre a plus tard"] },
    { label: "Lassitude", swatch: 1, keywords: ["fatigue","fatiguee","epuise","epuisee","marre","ras le bol","j en peux plus","plus la force"], phrases: ["reservoir a sec","fatigue de fond","batterie qui tourne au ralenti"] },
    { label: "Anticipation du pire", swatch: 9, keywords: ["va mal tourner","pire","catastrophe","echouer","va foirer","jamais reussir","va se passer mal","ca va mal se passer"], phrases: ["scenario catastrophe interieur","generateur de pire scenario","imagination catastrophiste"] },
    { label: "Contrôle", swatch: 6, keywords: ["dois verifier","il faut que je verifie","s assurer","assurer que","controler","veiller a","m assurer"], phrases: ["besoin de tout verifier","reflexe de controle","vigie interieure"] },
    { label: "Alerte", swatch: 4, keywords: ["danger","peur","inquiet","inquiete","angoisse","stresse","stress","risque","et si","panique","urgence","menace"], phrases: ["systeme d alerte","radar a danger","detecteur de menace"] },
    { label: "Pensée flottante", swatch: 10, keywords: [], phrases: ["esprit qui vagabonde","pensee de passage","petit nuage mental"] }
  ];

  var STYLES = [
    ["Ah, {m} qui refait son numéro.", "Encore {m} en pleine forme.", "Tiens, {m} qui pointe le bout de son nez."],
    ["Qui c'est qui s'active, là ? Ah oui, {m}.", "Devine qui revient ? {m}, toujours à l'heure.", "Ça te dit quelque chose ? C'est {m}, encore."],
    ["Encore ce vieux réflexe : {m} qui pointe le nez.", "Toujours là après tout ce temps, {m}.", "Un classique qui revient : {m}."],
    ["Ça, c'est {m}. Rien de plus.", "Juste {m} qui fait son travail.", "{m}, simplement — pas une vérité."],
    ["Toujours fidèle au poste, {m}.", "Ponctuel comme toujours, {m}.", "Fidèle à lui-même, {m}."]
  ];

  var ACTION_RULES = [
    { kw: ["loyer","virement","paiement","payer le"], text: "Vérifier le virement ou le paiement, et relancer si besoin." },
    { kw: ["facture"], text: "Vérifier la facture et la régler si ce n'est pas déjà fait." },
    { kw: ["rendez vous","rdv","medecin","dentiste"], text: "Confirmer ou noter le rendez-vous dans l'agenda." },
    { kw: ["mail","email","message a repondre","repondre au"], text: "Répondre au message quand tu as cinq minutes." },
    { kw: ["appeler","rappeler","passer un appel"], text: "Passer l'appel, ou te noter un rappel pour plus tard." },
    { kw: ["echeance","deadline","dossier","formulaire","declaration","impots","impot"], text: "Noter l'échéance et avancer une étape à la fois." },
    { kw: ["colis","livraison","remboursement"], text: "Vérifier le suivi ou le remboursement en ligne." },
    { kw: ["entretien","examen"], text: "Noter la date et préparer un point à la fois." }
  ];

  function normalize(s) {
    return s.toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[-']/g, " ");
  }

  function escapeRegex(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function compileMatchers(list) {
    return list.map(function (kw) { return new RegExp("\\b" + escapeRegex(kw) + "\\b"); });
  }
  MECHANISMS.forEach(function (cat) { cat.matchers = compileMatchers(cat.keywords); });
  ACTION_RULES.forEach(function (rule) { rule.matchers = compileMatchers(rule.kw); });

  function detectMechanism(norm) {
    for (var i = 0; i < MECHANISMS.length - 1; i++) {
      var cat = MECHANISMS[i];
      for (var j = 0; j < cat.matchers.length; j++) {
        if (cat.matchers[j].test(norm)) return cat;
      }
    }
    return MECHANISMS[MECHANISMS.length - 1];
  }

  function detectAction(norm) {
    for (var i = 0; i < ACTION_RULES.length; i++) {
      var rule = ACTION_RULES[i];
      for (var j = 0; j < rule.matchers.length; j++) {
        if (rule.matchers[j].test(norm)) return rule.text;
      }
    }
    return null;
  }

  var lastStyleIndex = -1;
  function pickStyle() {
    var idx;
    do { idx = Math.floor(Math.random() * STYLES.length); } while (STYLES.length > 1 && idx === lastStyleIndex);
    lastStyleIndex = idx;
    return STYLES[idx];
  }

  function reformulate(cat) {
    var templates = pickStyle();
    var phrase = cat.phrases[Math.floor(Math.random() * cat.phrases.length)];
    var template = templates[Math.floor(Math.random() * templates.length)];
    var text = template.replace("{m}", phrase);
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  function analyzeThought(raw) {
    var norm = normalize(raw);
    var cat = detectMechanism(norm);
    var reformulation = reformulate(cat);
    var actionText = detectAction(norm);
    return {
      label: cat.label,
      swatch: cat.swatch,
      reformulation: reformulation,
      column: actionText ? "action" : "relache",
      actionText: actionText
    };
  }

  function splitThoughts(raw) {
    var trimmed = raw.trim();
    if (!trimmed) return [];
    var blocks = trimmed.split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var result = [];
    blocks.forEach(function (block) {
      var parts = block.split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý])/).map(function (s) { return s.trim(); }).filter(Boolean);
      var allSubstantial = parts.length > 1 && parts.every(function (p) { return p.split(/\s+/).length >= 3; });
      if (allSubstantial) result.push.apply(result, parts);
      else result.push(block);
    });
    return result.filter(Boolean);
  }

  function uid() {
    return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  // ---------- AI mode (optional, calls a real LLM instead of the local heuristic) ----------
  // Everything here is opt-in: no network call happens unless the user turns on "Mode IA"
  // and enters an API key, both stored only in localStorage on this device. Mirrors the
  // judgment described in pensee-metacognition/SKILL.md: free-form mechanism label kept
  // consistent with labels already on the board, a varied light/amused reformulation that
  // never repeats the same opening twice in a row, and Relâche as the default classification
  // unless a concrete, specific action clearly falls out of the thought itself.
  var AI_SETTINGS_KEY = "mes-pensees.ai-settings.v1";
  var DEFAULT_MODELS = { anthropic: "claude-haiku-4-5-20251001", openai: "gpt-4o-mini" };
  var DEFAULT_OPENAI_URL = "https://api.openai.com/v1/chat/completions";

  function loadAiSettings() {
    try {
      var raw = localStorage.getItem(AI_SETTINGS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          return {
            enabled: !!parsed.enabled,
            provider: parsed.provider === "openai" ? "openai" : "anthropic",
            model: parsed.model || "",
            baseUrl: parsed.baseUrl || "",
            apiKey: parsed.apiKey || ""
          };
        }
      }
    } catch (e) {}
    return { enabled: false, provider: "anthropic", model: "", baseUrl: "", apiKey: "" };
  }
  function saveAiSettings(s) {
    try { localStorage.setItem(AI_SETTINGS_KEY, JSON.stringify(s)); } catch (e) {}
  }
  var aiSettings = loadAiSettings();

  function existingLabels() {
    var seen = {};
    var out = [];
    state.cards.forEach(function (c) {
      if (c.label && !seen[c.label]) { seen[c.label] = true; out.push(c.label); }
    });
    MECHANISMS.forEach(function (m) {
      if (m.label !== "Pensée flottante" && !seen[m.label]) { seen[m.label] = true; out.push(m.label); }
    });
    return out;
  }

  // Swatch assignment for AI-invented labels: reuse a swatch already tied to that exact
  // label, otherwise cycle through the 11 available swatches (0–10), same pool the local
  // engine uses, wrapping around once all are taken (matches the skill's note that colors
  // get reused/managed rather than growing without bound).
  var labelSwatchMap = null;
  function buildLabelSwatchMap() {
    var map = {};
    MECHANISMS.forEach(function (m) { map[m.label] = m.swatch; });
    state.cards.forEach(function (c) {
      if (c.label != null && c.swatch != null && !(c.label in map)) map[c.label] = c.swatch;
    });
    return map;
  }
  function swatchForLabel(label) {
    if (!labelSwatchMap) labelSwatchMap = buildLabelSwatchMap();
    if (label in labelSwatchMap) return labelSwatchMap[label];
    var used = {};
    Object.keys(labelSwatchMap).forEach(function (k) { used[labelSwatchMap[k]] = true; });
    var swatch = 0;
    for (var i = 0; i < 11; i++) { if (!used[i]) { swatch = i; break; } }
    labelSwatchMap[label] = swatch;
    return swatch;
  }

  function buildAiPrompt(raw, labels) {
    return [
      "Tu observes une pensée avec la technique de défusion cognitive (TCC/ACT) : nommer le",
      "mécanisme mental à l'œuvre pour l'observer comme un événement passager plutôt que de le",
      "vivre comme un fait. Ce n'est pas un diagnostic clinique — garde un ton curieux et",
      "bienveillant, jamais analytique ou surplombant.",
      "",
      "Pensée : " + JSON.stringify(raw),
      "",
      "Étiquettes déjà utilisées sur le tableau (réutilise-en une si elle convient, plutôt que",
      "d'en créer une légèrement différente) : " + (labels.length ? labels.join(", ") : "(aucune pour l'instant)"),
      "",
      "Réponds avec UNIQUEMENT un objet JSON, sans texte autour, avec exactement ces clés :",
      '{"label": string, "reformulation": string, "column": "relache" | "action", "actionText": string | null}',
      "",
      "- label : 1 à 3 mots, majuscule initiale, nommant le mécanisme (ex. \"Alerte\",",
      "  \"Anticipation du pire\", \"Comparaison\"). Libre, mais reste cohérent avec les étiquettes",
      "  déjà listées ci-dessus quand l'une d'elles convient.",
      "- reformulation : une phrase qui transforme la pensée en observation détachée du",
      "  mécanisme qui l'a produite (constat neutre + attribution à un \"système\"/mécanisme",
      "  interne), ton léger, presque amusé. Varie l'ouverture et la tournure — ne réutilise",
      "  jamais une formule toute faite du type \"Tiens, voilà...\" de façon systématique ;",
      "  alterne librement entre constat amusé, question rhétorique, décalage temporel,",
      "  sobriété, clin d'œil, etc.",
      "- column : \"relache\" par défaut (la grande majorité des pensées — rien de concret à",
      "  faire, la reformulation suffit). \"action\" seulement si une étape précise et réalisable",
      "  ressort clairement de la pensée elle-même.",
      "- actionText : si column est \"action\", une phrase courte, concrète, jamais anxiogène",
      "  (un pense-bête, pas une nouvelle inquiétude). Sinon null."
    ].join("\n");
  }

  function extractJson(text) {
    var start = text.indexOf("{");
    var end = text.lastIndexOf("}");
    if (start === -1 || end === -1 || end < start) throw new Error("Réponse IA sans JSON exploitable.");
    return JSON.parse(text.slice(start, end + 1));
  }

  function callAnthropic(prompt, settings) {
    return fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": settings.apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({
        model: settings.model || DEFAULT_MODELS.anthropic,
        max_tokens: 400,
        messages: [{ role: "user", content: prompt }]
      })
    }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { throw new Error("Anthropic " + res.status + " : " + t.slice(0, 200)); });
      return res.json();
    }).then(function (data) {
      var text = data && data.content && data.content[0] && data.content[0].text;
      if (!text) throw new Error("Réponse Anthropic vide.");
      return extractJson(text);
    });
  }

  function callOpenAiCompatible(prompt, settings) {
    var url = settings.baseUrl || DEFAULT_OPENAI_URL;
    return fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "authorization": "Bearer " + settings.apiKey
      },
      body: JSON.stringify({
        model: settings.model || DEFAULT_MODELS.openai,
        messages: [{ role: "user", content: prompt }],
        response_format: { type: "json_object" }
      })
    }).then(function (res) {
      if (!res.ok) return res.text().then(function (t) { throw new Error("API " + res.status + " : " + t.slice(0, 200)); });
      return res.json();
    }).then(function (data) {
      var text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!text) throw new Error("Réponse vide.");
      return extractJson(text);
    });
  }

  function analyzeThoughtAI(raw) {
    var settings = aiSettings;
    if (!settings.enabled || !settings.apiKey) return Promise.reject(new Error("Mode IA non configuré."));
    var prompt = buildAiPrompt(raw, existingLabels());
    var call = settings.provider === "openai" ? callOpenAiCompatible(prompt, settings) : callAnthropic(prompt, settings);
    return call.then(function (parsed) {
      if (!parsed || typeof parsed.label !== "string" || typeof parsed.reformulation !== "string") {
        throw new Error("Réponse IA incomplète.");
      }
      var column = parsed.column === "action" ? "action" : "relache";
      return {
        label: parsed.label.trim(),
        swatch: swatchForLabel(parsed.label.trim()),
        reformulation: parsed.reformulation.trim(),
        column: column,
        actionText: column === "action" && parsed.actionText ? String(parsed.actionText).trim() : null,
        aiGenerated: true
      };
    });
  }

  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function formatDate(iso) {
    var d = new Date(iso);
    return pad(d.getDate()) + "/" + pad(d.getMonth() + 1);
  }

  // ---------- state ----------
  var state = load();
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.cards)) return parsed;
      }
    } catch (e) {}
    return { cards: [], totalObserved: 0 };
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  function cardsByColumn(col) {
    return state.cards
      .filter(function (c) { return c.column === col; })
      .sort(function (a, b) { return a.order - b.order; });
  }

  function nextOrder(col) {
    var list = cardsByColumn(col);
    if (!list.length) return 0;
    return list[0].order - 1; // new cards float to top
  }

  // ---------- rendering ----------
  var listEls = { relache: document.getElementById("listRelache"), action: document.getElementById("listAction") };
  var countEls = { relache: document.getElementById("countRelache"), action: document.getElementById("countAction") };
  var counterLine = document.getElementById("counterLine");

  function renderCounter() {
    var n = state.totalObserved || 0;
    if (n === 0) { counterLine.textContent = ""; return; }
    counterLine.textContent = n + (n > 1 ? " pensées observées jusqu'ici." : " pensée observée jusqu'ici.");
  }

  function renderBoard() {
    ["relache", "action"].forEach(function (col) {
      var list = cardsByColumn(col);
      countEls[col].textContent = list.length;
      var container = listEls[col];
      container.innerHTML = "";
      if (!list.length) {
        var empty = document.createElement("div");
        empty.className = "empty-state";
        empty.textContent = col === "relache" ? "Rien ici pour l'instant." : "Aucune action en attente.";
        container.appendChild(empty);
        return;
      }
      list.forEach(function (card) { container.appendChild(buildCardEl(card)); });
    });
    renderCounter();
  }

  function buildCardEl(card) {
    var el = document.createElement("div");
    el.className = "card sw-" + card.swatch + (card.aiPending ? " ai-pending" : "");
    el.dataset.id = card.id;
    el.tabIndex = 0;

    var row1 = document.createElement("div");
    row1.className = "card-row1";

    var grip = document.createElement("span");
    grip.className = "grip";
    grip.setAttribute("aria-hidden", "true");
    grip.textContent = "⠿";
    row1.appendChild(grip);

    var date = document.createElement("span");
    date.className = "card-date";
    date.textContent = formatDate(card.createdAt);
    row1.appendChild(date);

    var actions = document.createElement("div");
    actions.className = "card-actions";
    var delBtn = document.createElement("button");
    delBtn.className = "icon-btn danger";
    delBtn.title = "Supprimer";
    delBtn.setAttribute("aria-label", "Supprimer la carte");
    delBtn.textContent = "✕";
    delBtn.addEventListener("click", function () { deleteCard(card.id); });
    actions.appendChild(delBtn);
    row1.appendChild(actions);

    el.appendChild(row1);

    var chip = document.createElement("span");
    chip.className = "label-chip";
    chip.textContent = card.label;
    el.appendChild(chip);

    var raw = document.createElement("div");
    raw.className = "raw-thought";
    raw.textContent = card.raw;
    raw.title = "Cliquer pour déplier / replier";
    raw.addEventListener("click", function () { raw.classList.toggle("expanded"); });
    el.appendChild(raw);

    var reform = document.createElement("div");
    reform.className = "reformulation";
    reform.textContent = card.reformulation;
    el.appendChild(reform);

    if (card.actionText) {
      var actionLine = document.createElement("div");
      actionLine.className = "action-line";
      actionLine.innerHTML = "<span>→</span><span>" + escapeHtml(card.actionText) + "</span>";
      el.appendChild(actionLine);
    }

    if (card.aiError) {
      var errLine = document.createElement("div");
      errLine.className = "card-error";
      errLine.textContent = "IA indisponible, reformulation locale utilisée.";
      el.appendChild(errLine);
    } else if (card.aiGenerated) {
      var badge = document.createElement("span");
      badge.className = "ai-badge";
      badge.textContent = "Analysé par IA";
      el.appendChild(badge);
    }

    var moveBtn = document.createElement("button");
    moveBtn.className = "move-btn";
    var otherCol = card.column === "relache" ? "action" : "relache";
    moveBtn.textContent = otherCol === "action" ? "→ Action" : "→ Relâche";
    moveBtn.addEventListener("click", function () { moveCard(card.id, otherCol, true); });
    el.appendChild(moveBtn);

    grip.addEventListener("pointerdown", function (ev) { startDrag(ev, card.id, el); });

    return el;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ---------- create ----------
  function addThought(raw) {
    var fragments = splitThoughts(raw);
    var useAi = aiSettings.enabled && aiSettings.apiKey;
    fragments.forEach(function (fragment) {
      // Always compute the local heuristic result first: it's instant, and doubles as the
      // fallback if AI mode is off, unconfigured, or the call fails.
      var result = analyzeThought(fragment);
      var card = {
        id: uid(),
        raw: fragment,
        label: result.label,
        swatch: result.swatch,
        reformulation: result.reformulation,
        column: result.column,
        actionText: result.actionText,
        aiGenerated: false,
        aiPending: useAi,
        createdAt: new Date().toISOString(),
        order: nextOrder(result.column)
      };
      state.cards.push(card);
      state.totalObserved = (state.totalObserved || 0) + 1;

      if (useAi) {
        analyzeThoughtAI(fragment).then(function (aiResult) {
          applyAiResult(card.id, aiResult);
        }).catch(function () {
          applyAiFailure(card.id);
        });
      }
    });
    save();
    renderBoard();
  }

  function applyAiResult(id, aiResult) {
    var card = state.cards.find(function (c) { return c.id === id; });
    if (!card) return;
    card.label = aiResult.label;
    card.swatch = aiResult.swatch;
    card.reformulation = aiResult.reformulation;
    card.actionText = aiResult.actionText;
    card.aiGenerated = true;
    card.aiPending = false;
    card.aiError = false;
    // Moving column post-hoc only if AI disagrees with the local heuristic's placement.
    if (aiResult.column !== card.column) {
      card.column = aiResult.column;
      card.order = nextOrder(aiResult.column);
    }
    save();
    renderBoard();
  }

  function applyAiFailure(id) {
    var card = state.cards.find(function (c) { return c.id === id; });
    if (!card) return;
    card.aiPending = false;
    card.aiError = true;
    save();
    renderBoard();
  }

  function moveCard(id, targetCol, toTop) {
    var card = state.cards.find(function (c) { return c.id === id; });
    if (!card) return;
    card.column = targetCol;
    card.order = toTop ? nextOrder(targetCol) : (cardsByColumn(targetCol).slice(-1)[0] || { order: -1 }).order + 1;
    save();
    renderBoard();
  }

  // ---------- delete + undo ----------
  var pendingDelete = null;
  var toastEl = document.getElementById("toast");
  var toastMsg = document.getElementById("toastMsg");
  var toastBar = document.getElementById("toastBar");
  var undoBtn = document.getElementById("undoBtn");

  function deleteCard(id) {
    finalizePendingDelete();
    var idx = state.cards.findIndex(function (c) { return c.id === id; });
    if (idx === -1) return;
    var card = state.cards.splice(idx, 1)[0];
    save();
    renderBoard();
    showToast(card);
  }

  function finalizePendingDelete() {
    if (pendingDelete) {
      clearTimeout(pendingDelete.timeoutId);
      pendingDelete = null;
    }
    toastEl.hidden = true;
  }

  function showToast(card) {
    pendingDelete = { card: card };
    toastMsg.textContent = "Pensée supprimée.";
    toastEl.hidden = false;
    toastBar.style.animation = "none";
    void toastBar.offsetWidth;
    toastBar.style.animation = "shrink 5s linear forwards";
    pendingDelete.timeoutId = setTimeout(function () {
      pendingDelete = null;
      toastEl.hidden = true;
    }, 5000);
  }

  undoBtn.addEventListener("click", function () {
    if (!pendingDelete) return;
    clearTimeout(pendingDelete.timeoutId);
    state.cards.push(pendingDelete.card);
    pendingDelete = null;
    toastEl.hidden = true;
    save();
    renderBoard();
  });

  document.getElementById("clearAllBtn").addEventListener("click", function () {
    if (!state.cards.length) return;
    if (window.confirm("Vider tout le tableau ? Cette action est définitive.")) {
      state.cards = [];
      save();
      renderBoard();
    }
  });

  // ---------- composer ----------
  var textarea = document.getElementById("thoughtInput");
  var submitBtn = document.getElementById("submitBtn");

  function updateSubmitState() {
    submitBtn.disabled = textarea.value.trim().length === 0;
  }
  textarea.addEventListener("input", updateSubmitState);
  textarea.addEventListener("keydown", function (ev) {
    if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
      ev.preventDefault();
      submit();
    }
  });
  submitBtn.addEventListener("click", submit);

  function submit() {
    var val = textarea.value;
    if (!val.trim()) return;
    addThought(val);
    textarea.value = "";
    updateSubmitState();
    textarea.focus();
  }

  // ---------- AI settings UI ----------
  var aiToggle = document.getElementById("aiModeToggle");
  var composerHint = document.getElementById("composerHint");
  var settingsBtn = document.getElementById("aiSettingsBtn");
  var settingsBackdrop = document.getElementById("aiSettingsBackdrop");
  var settingsCloseBtn = document.getElementById("aiSettingsCloseBtn");
  var settingsSaveBtn = document.getElementById("aiSettingsSaveBtn");
  var settingsClearBtn = document.getElementById("aiKeyClearBtn");
  var settingsError = document.getElementById("aiSettingsError");
  var providerSelect = document.getElementById("aiProviderSelect");
  var modelInput = document.getElementById("aiModelInput");
  var baseUrlField = document.getElementById("aiBaseUrlField");
  var baseUrlInput = document.getElementById("aiBaseUrlInput");
  var keyInput = document.getElementById("aiKeyInput");

  var LOCAL_HINT = "⌘/Ctrl + Entrée pour déposer. Tout est analysé ici, dans ton navigateur — rien n'est envoyé nulle part.";
  var AI_HINT = "⌘/Ctrl + Entrée pour déposer. Mode IA activé : chaque pensée est envoyée au fournisseur configuré pour analyse.";

  function refreshToggleUI() {
    aiToggle.checked = aiSettings.enabled;
    composerHint.textContent = aiSettings.enabled ? AI_HINT : LOCAL_HINT;
  }

  aiToggle.addEventListener("change", function () {
    if (aiToggle.checked && !aiSettings.apiKey) {
      aiToggle.checked = false;
      openSettingsModal();
      return;
    }
    aiSettings.enabled = aiToggle.checked;
    saveAiSettings(aiSettings);
    refreshToggleUI();
  });

  function providerLabelSync() {
    baseUrlField.hidden = providerSelect.value !== "openai";
    if (!modelInput.value) modelInput.placeholder = DEFAULT_MODELS[providerSelect.value] || "";
  }
  providerSelect.addEventListener("change", providerLabelSync);

  function openSettingsModal() {
    providerSelect.value = aiSettings.provider;
    modelInput.value = aiSettings.model;
    baseUrlInput.value = aiSettings.baseUrl;
    keyInput.value = aiSettings.apiKey;
    settingsError.hidden = true;
    providerLabelSync();
    settingsBackdrop.hidden = false;
    keyInput.focus();
  }
  function closeSettingsModal() { settingsBackdrop.hidden = true; }

  settingsBtn.addEventListener("click", openSettingsModal);
  settingsCloseBtn.addEventListener("click", closeSettingsModal);
  settingsBackdrop.addEventListener("click", function (ev) {
    if (ev.target === settingsBackdrop) closeSettingsModal();
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape" && !settingsBackdrop.hidden) closeSettingsModal();
  });

  settingsSaveBtn.addEventListener("click", function () {
    var key = keyInput.value.trim();
    if (!key) {
      settingsError.textContent = "Renseigne une clé API pour activer le Mode IA (ou laisse le Mode IA désactivé).";
      settingsError.hidden = false;
      return;
    }
    aiSettings.provider = providerSelect.value === "openai" ? "openai" : "anthropic";
    aiSettings.model = modelInput.value.trim();
    aiSettings.baseUrl = baseUrlInput.value.trim();
    aiSettings.apiKey = key;
    aiSettings.enabled = true;
    saveAiSettings(aiSettings);
    labelSwatchMap = null; // rebuild lazily, in case labels shifted while modal was open
    refreshToggleUI();
    closeSettingsModal();
  });

  settingsClearBtn.addEventListener("click", function () {
    aiSettings = { enabled: false, provider: aiSettings.provider, model: "", baseUrl: "", apiKey: "" };
    saveAiSettings(aiSettings);
    keyInput.value = "";
    modelInput.value = "";
    baseUrlInput.value = "";
    refreshToggleUI();
  });

  refreshToggleUI();

  // ---------- drag & drop (pointer events, mouse + touch) ----------
  var drag = null;

  function startDrag(ev, id, cardEl) {
    ev.preventDefault();
    var rect = cardEl.getBoundingClientRect();
    var placeholder = document.createElement("div");
    placeholder.className = "placeholder";
    placeholder.style.height = rect.height + "px";
    cardEl.parentNode.insertBefore(placeholder, cardEl.nextSibling);

    cardEl.classList.add("dragging");
    var floater = cardEl.cloneNode(true);
    floater.classList.remove("dragging");
    floater.classList.add("card-floating");
    floater.style.width = rect.width + "px";
    floater.style.left = rect.left + "px";
    floater.style.top = rect.top + "px";
    document.body.appendChild(floater);

    drag = {
      id: id,
      cardEl: cardEl,
      placeholder: placeholder,
      floater: floater,
      offsetX: ev.clientX - rect.left,
      offsetY: ev.clientY - rect.top
    };

    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", onDragMove);
    window.addEventListener("pointerup", onDragEnd);
    window.addEventListener("pointercancel", onDragEnd);
  }

  function onDragMove(ev) {
    if (!drag) return;
    drag.floater.style.left = (ev.clientX - drag.offsetX) + "px";
    drag.floater.style.top = (ev.clientY - drag.offsetY) + "px";

    var overCol = null;
    ["relache", "action"].forEach(function (col) {
      var r = listEls[col].getBoundingClientRect();
      var pad = 40;
      if (ev.clientX >= r.left - pad && ev.clientX <= r.right + pad && ev.clientY >= r.top - pad && ev.clientY <= r.bottom + pad) {
        overCol = col;
      }
    });
    if (!overCol) return;

    var container = listEls[overCol];
    var siblings = Array.prototype.slice.call(container.children).filter(function (el) {
      return el !== drag.placeholder && el.classList && el.classList.contains("card");
    });

    var inserted = false;
    for (var i = 0; i < siblings.length; i++) {
      var r2 = siblings[i].getBoundingClientRect();
      var mid = r2.top + r2.height / 2;
      if (ev.clientY < mid) {
        container.insertBefore(drag.placeholder, siblings[i]);
        inserted = true;
        break;
      }
    }
    if (!inserted) container.appendChild(drag.placeholder);
  }

  function onDragEnd() {
    if (!drag) return;
    window.removeEventListener("pointermove", onDragMove);
    window.removeEventListener("pointerup", onDragEnd);
    window.removeEventListener("pointercancel", onDragEnd);
    document.body.style.userSelect = "";

    var targetCol = drag.placeholder.parentNode === listEls.action ? "action" : "relache";
    var siblings = Array.prototype.slice.call(drag.placeholder.parentNode.children).filter(function (el) {
      return el.classList && (el.classList.contains("card") || el === drag.placeholder);
    });
    var index = siblings.indexOf(drag.placeholder);

    var others = cardsByColumn(targetCol).filter(function (c) { return c.id !== drag.id; });
    var card = state.cards.find(function (c) { return c.id === drag.id; });
    card.column = targetCol;

    others.splice(index, 0, card);
    others.forEach(function (c, i) { c.order = i; });

    drag.placeholder.remove();
    drag.floater.remove();
    drag = null;

    save();
    renderBoard();
  }

  // ---------- init ----------
  renderBoard();
  updateSubmitState();
})();
