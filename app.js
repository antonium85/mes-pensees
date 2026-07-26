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
    el.className = "card sw-" + card.swatch;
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
    fragments.forEach(function (fragment) {
      var result = analyzeThought(fragment);
      var card = {
        id: uid(),
        raw: fragment,
        label: result.label,
        swatch: result.swatch,
        reformulation: result.reformulation,
        column: result.column,
        actionText: result.actionText,
        createdAt: new Date().toISOString(),
        order: nextOrder(result.column)
      };
      state.cards.push(card);
      state.totalObserved = (state.totalObserved || 0) + 1;
    });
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
