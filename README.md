# Mes pensées

A single-page, self-contained web app for observing your own thoughts — inspired by the
[`pensee-metacognition`](pensee-metacognition/SKILL.md) Claude skill, reimplemented as a
private, offline Trello-style board.

Write a thought in the composer. The app spots the mental mechanism behind it (alerte,
anticipation du pire, comparaison, auto-critique, perfectionnisme, évitement, lassitude,
rumination, besoin de validation, contrôle...), offers a lighter reformulation, and sorts
the card into **Relâche** (default — the reframe is enough) or **Action** (a concrete step
was detected).

## Local engine vs. AI mode

By default, the app runs the same reasoning shape (mechanism → reformulation → Relâche/Action)
as a **local, rule-based JavaScript engine**: French keyword matching, a small bank of
reformulation templates in five alternating tones, and a handful of "concrete task detected"
rules for the Action column. It's a simulation of the skill's judgment, not a call to it — no
server, no API key, nothing leaves the browser.

If you want the real thing, click the ⚙︎ button, pick a provider (Anthropic, or any
OpenAI-compatible endpoint), and paste an API key. Turning on **Mode IA** sends each new
thought straight from your browser to that provider using a prompt derived from
[`pensee-metacognition/SKILL.md`](pensee-metacognition/SKILL.md), and the card updates in place
once the response comes back (it shows the local result immediately, dimmed, while it waits).
If the call fails for any reason — bad key, offline, rate limit — the card just keeps the local
result with a small notice; nothing breaks.

## Privacy

The board lives in the browser's `localStorage` (key `mes-pensees.board.v1`). AI settings
(provider, model, API key) live in a separate key, `mes-pensees.ai-settings.v1`, so clearing
one never touches the other.

With Mode IA off (the default), there is no network call anywhere in `app.js`. With Mode IA on,
each thought you submit is sent directly from your browser to the provider you configured —
and only to that provider; the key is never sent anywhere else and never leaves your device
except in that one request.

## Features

- **Composer** — one thought-bubble textarea. ⌘/Ctrl+Enter or the button submits. A message
  with several thoughts (separated by line breaks or clear sentence boundaries) is split and
  analyzed as separate cards.
- **Analysis engine (local)** — word-boundary regex matching against a French keyword list per
  mechanism, a varied reformulation (never the same tone twice in a row), and Relâche/Action
  sorting based on whether a concrete pending task was detected.
- **Analysis engine (AI mode, opt-in)** — same shape, decided by a real LLM (Anthropic or any
  OpenAI-compatible provider) instead of keyword rules; free-form mechanism labels that stay
  consistent with what's already on the board, real language understanding for the
  Relâche/Action call. Off by default; needs a provider + API key entered in the ⚙︎ settings
  panel.
- **Board** — two Trello-style columns, drag-and-drop (pointer events, works with mouse and
  touch) plus a `→ Action` / `→ Relâche` button for accessibility, pastel label chips whose
  colors are assigned once and persisted across visits.
- **Delete + undo** — deleting a card shows a 5-second undo toast before it's gone for good.
- **Light/dark** — follows the OS theme; both are designed, not just inverted.

## Files

| File | Role |
|---|---|
| `index.html` | Page structure/markup only |
| `style.css` | All styling — palette tokens (light/dark), layout, card/board/toast styles |
| `app.js` | Everything else: the analysis engine, state (load/save to `localStorage`), rendering, drag-and-drop, delete/undo |
| `pensee-metacognition/SKILL.md` | The original Claude skill this app takes its logic and tone from — the source of truth for mechanism labels, reformulation voice, and the Relâche/Action rule |
| `CLAUDE.md` | Workflow notes for making future changes to this project |

## Running it locally

It's static — no build step. Two ways to open it:

```bash
open index.html
```

Or, for a closer match to how it'll behave when served for real (and to avoid any
`file://` character-encoding quirks in some browsers):

```bash
python3 -m http.server 8743
```

then visit `http://localhost:8743/index.html`.

## Known limitations

- Keyword matching is heuristic: it will miss phrasings it doesn't recognize and, rarely,
  misfire on unrelated text. See [CLAUDE.md](CLAUDE.md) for how to extend the keyword lists.
- `localStorage` is per-browser, per-device — there's no sync across devices, and no export
  yet.
