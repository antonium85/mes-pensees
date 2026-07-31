# CLAUDE.md — working notes for this project

This file is for whoever (human or Claude) comes back to extend **Mes pensées**. See
[README.md](README.md) for what the app does; this is the "how to change it safely" doc.

## Where things live

- `index.html` — structure only. No inline styles or scripts belong here.
- `style.css` — all styling. Color/shadow/font tokens are CSS custom properties on `:root`,
  redefined under `@media (prefers-color-scheme: dark)` and again under
  `:root[data-theme="dark"]` / `:root[data-theme="light"]` (explicit theme override wins over
  the OS preference). Pastel label swatches are `.sw-0` … `.sw-10`, each with a light value and
  a dark override — keep both in sync when touching one.
- `app.js` — one IIFE, no build step, no dependencies. Roughly top to bottom:
  1. `MECHANISMS` / `STYLES` / `ACTION_RULES` — the content data (see below).
  2. `normalize` / `detectMechanism` / `detectAction` / `reformulate` / `analyzeThought` —
     the local heuristic analysis pipeline.
  3. `splitThoughts` — turns one textarea submission into 1+ thought fragments.
  4. State (`load`/`save`, backed by `localStorage`) and rendering (`renderBoard`,
     `buildCardEl`).
  5. Delete/undo (`deleteCard`, `showToast`, 5s `setTimeout`).
  6. **AI mode** (`loadAiSettings`/`saveAiSettings`, `analyzeThoughtAI`, `callAnthropic`/
     `callOpenAiCompatible`, `swatchForLabel`) — see below.
  7. Composer wiring + AI settings modal wiring.
  8. Drag-and-drop, implemented with raw Pointer Events (not HTML5 DnD) so it works with both
     mouse and touch.
- `pensee-metacognition/SKILL.md` — the original live-Claude skill. This is the **source of
  truth for voice and judgment calls** (what counts as an "Action", how blunt vs. gentle a
  reformulation should be, the Relâche-is-default bias) for *both* the local heuristic engine
  and the AI-mode prompt. When in doubt about whether a change is in keeping with the app's
  intent, check here first.

## AI mode

The app has two analysis engines side by side:

- **Local (default)** — the existing keyword-matching pipeline described above. Zero network
  calls, always available, always the first thing computed for a new card so the UI never
  blocks.
- **AI mode (opt-in)** — when the user turns on "Mode IA" (header toggle) and has saved an API
  key in the settings modal (⚙︎ button), `addThought` still creates the card from the local
  result immediately (marked `aiPending: true`, dimmed via `.ai-pending`), then fires
  `analyzeThoughtAI()` in the background and patches the card in place via `applyAiResult` /
  `applyAiFailure` when the network call settles.

Key design points, in case you're extending this:

- **Two providers, one prompt.** `buildAiPrompt()` builds a single prompt (translated straight
  from `pensee-metacognition/SKILL.md`'s steps 1–4: free-form mechanism label kept consistent
  with labels already on the board, varied light/amused reformulation, Relâche-by-default
  classification) and asks for strict JSON back
  (`{label, reformulation, column, actionText}`). `callAnthropic` hits the Messages API
  directly from the browser (`anthropic-dangerous-direct-browser-access: true` header is
  required for this — there is no backend proxy); `callOpenAiCompatible` hits any
  `chat/completions`-shaped endpoint with `response_format: json_object`. Both funnel through
  `extractJson()`, which just grabs the outermost `{...}` — robust to a model that adds stray
  prose around the JSON despite instructions.
- **Free-form labels, capped swatch pool.** Unlike the local engine's fixed 11-entry
  `MECHANISMS` list, the AI is explicitly allowed to invent a new label (mirrors the skill's
  Trello-label behavior). `swatchForLabel()` gives a brand-new label the next unused swatch
  index (0–10, built from `MECHANISMS` + labels already seen on cards) and reuses it for any
  later card with the exact same label string; once all 11 are taken it starts reusing them.
  `labelSwatchMap` is a lazy cache — reset it (`labelSwatchMap = null`) if you mutate labels or
  cards out from under it (see the settings-save handler for an example).
- **Fail silently into the local result.** If the network call throws for any reason (bad key,
  offline, malformed JSON, wrong shape), `applyAiFailure` just clears `aiPending` and sets
  `aiError: true` — the card keeps whatever the local engine already produced, plus a small
  inline notice (`.card-error`). Nothing ever blocks on the network call or throws past
  `addThought`.
- **Storage separation.** AI settings (`enabled`, `provider`, `model`, `baseUrl`, `apiKey`) live
  in their own `localStorage` key, `mes-pensees.ai-settings.v1` — deliberately *not* merged into
  the board's `mes-pensees.board.v1`, so clearing/exporting the board never touches the key, and
  vice versa. The key never leaves the browser except in the direct `fetch()` call to whichever
  provider the user picked.

## Adding or adjusting a mechanism (label)

1. Add an entry to `MECHANISMS` in `app.js`: `label`, an unused `swatch` index (0–10; add a new
   `.sw-N` pair in `style.css` if you need a 12th), `keywords` (normalized French: lowercase, no
   accents, hyphens/apostrophes replaced with spaces — see `normalize()`), and 2–3 `phrases`
   (short noun phrases naming the mechanism, used to fill the `{m}` slot in `STYLES`).
2. Keywords are matched with **word-boundary regex** (`compileMatchers`), not substring
   `.includes()`. This is deliberate: substring matching both misses inflected phrasings
   (`"je suis nul"` won't match `"je suis vraiment nul"`) and produces false positives (`"nul"`
   as a substring would match inside `"annuler"`). Prefer single distinctive words over long
   fixed phrases where it's safe to do so — they generalize better.
3. Order matters in `MECHANISMS`: `detectMechanism` returns the **first** category that
   matches, top to bottom, with the last entry (`Pensée flottante`) as the fallback. Put more
   specific/rare mechanisms above more common/generic-sounding keyword sets.

## Adding an Action rule

Add `{ kw: [...], text: "..." }` to `ACTION_RULES` in `app.js`. Same word-boundary matching
applies. Keep `text` short, concrete, and non-anxiogenic (a pense-bête, not a new worry) —
that tone rule comes straight from the skill.

## Testing a change

There's no test suite — this is a small heuristic app, verified by hand in a browser. A
`.claude/launch.json` config (`static-preview`, `python3 -m http.server 8743`) is checked in
for this.

1. Start the server and open `http://localhost:8743/index.html` (don't test via a bare
   `file://` path — some browsers guess the wrong character encoding without a server response
   header, which will mangle every accented character on the page silently).
2. Checklist after any change:
   - Accented text renders correctly (Relâche, Évitement, étiquette chips) — a stray mojibake
     character means the charset isn't being served correctly, not a content bug.
   - Toast stays hidden on fresh load (`localStorage.clear(); location.reload()`), and it *is*
     visible immediately after a delete, with the 5s bar shrinking.
   - Undo actually restores the card. Because there's a real 5-second window, testing this
     through a slow tool round-trip can make undo look broken when it isn't — verify quickly,
     or dispatch the click via `document.getElementById('undoBtn').click()` in the same JS
     execution as the delete to remove round-trip timing from the test.
   - A few representative phrases land in the mechanism you expect (including a phrase with an
     intensifier in the middle, e.g. "je suis **vraiment** nul", to catch keyword-matching
     regressions).
   - Dark mode (`prefers-color-scheme: dark` or the page's own `data-theme` attribute) has
     legible contrast and correct tints for both columns.
   - Drag-and-drop moves a card between columns and persists after reload.
   - **AI mode**: toggling "Mode IA" on without a saved key opens the settings modal instead of
     enabling it. Saving a key enables the toggle and persists to `mes-pensees.ai-settings.v1`
     (check this key is separate from `mes-pensees.board.v1` in devtools). Submitting a thought
     with AI mode on shows the card immediately in `.ai-pending` state (dimmed, local result),
     then updates in place once the call resolves — test both the success path (card gets
     `.ai-badge`, label/reformulation/column change) and the failure path (bad/fake key → card
     keeps the local result and shows `.card-error`, no console-breaking exception). There's no
     live browser available in the assistant's sandbox for this project's automated checks —
     the jsdom-based script used during development (stubbing `window.fetch`) is a reasonable
     template if you want a repeatable regression check without burning real API calls.
- If testing via an automated browser tool, prefer clicking through element refs (from an
     accessibility-tree read) over raw pixel coordinates — viewport/screenshot scaling in some
     tool setups is inconsistent across calls, which makes raw-coordinate clicks land in the
     wrong place. For drag-and-drop specifically, a coordinate-based synthetic drag may not
     dispatch real Pointer Events at all; dispatching `pointerdown`/`pointermove`/`pointerup`
     manually via JS at real `getBoundingClientRect()` coordinates is the reliable way to verify
     the drag logic itself.
3. Watch for CSS specificity traps: a class selector (e.g. `.toast { display: flex }`) and the
   UA `[hidden]` selector have equal specificity, so whichever is declared later in the
   stylesheet wins the tie — not necessarily `[hidden]`. Any element that's toggled with the
   `hidden` attribute needs an explicit `.the-class[hidden] { display: none; }` rule to be safe.

## If you ever re-publish this as a Claude Artifact

Artifacts are a single file with no `<!doctype>`/`<html>`/`<head>`/`<body>` wrapper (the
publish step adds that) and no external `<link>`/`<script src>` — everything must be inlined.
To go from this repo back to a single artifact file: paste `style.css`'s contents into a
`<style>` block and `app.js`'s contents into a `<script>` block, in that order, after a `<title>`
tag, dropping the `<!doctype>`/`<html>`/`<head>`/`<body>` tags from `index.html`. Also drop the
`<meta charset="utf-8">` — the artifact publish skeleton sets this itself.
