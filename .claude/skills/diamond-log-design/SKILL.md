---
name: diamond-log-design
description: Diamond Log's design rules. Read this before adding or changing any screen, card, button, form, table, message or animation in index.html, app.css or app.js, so new UI matches the app instead of guessing at "modern" or "clean". Covers colour tokens, type, spacing, components, touch targets, contrast, motion, states and wording, drawn from the app's own stylesheet plus Apple's Human Interface Guidelines, Material 3 and WCAG 2.2.
---

# Diamond Log design rules

Diamond Log is a phone-first app used at the field, often one-handed, in sun or at night, sometimes with no signal. Players log pens and games; coaches scan a team. Every rule below serves that: **plain, quick to read, big enough to tap, and the same everywhere.**

Don't reach for words like "modern", "premium" or "sleek". Use the tokens and patterns here. If something new is needed, build it from these parts and add it to this file.

## 1. Look: one system, already set

The live look is the block in `app.css` headed `Look (after Dylan's reference screenshots)` (`:root:not([data-look-off])`). It's dark, with quiet rounded tiles, BQ maroon and gold, and one font family. The earlier light/dark tokens at the top of the file are the fallback. Style against the variables and never hard-code a hex value.

| Token | Use |
|---|---|
| `--bg` | page background |
| `--surface` | cards, days, stats, the ring panel |
| `--fill` | unselected buttons and inputs (subtle lift on surface) |
| `--ink` | body text |
| `--muted` | secondary text, labels, captions (6.8:1 on surface) |
| `--line` | hairlines and borders |
| `--brand` | BQ maroon: primary button, selected segment, tab bar |
| `--gold` | the one accent: selected border, today's outline, header rule, BQ tag text |
| `--hit` / `--miss` | good / bad results only (strike, target met / pain, over max) |
| `--warn` | "needs doing" messages (`.gwarn`, `.notice`) |
| `--intent` | focus rings and the intended-zone marker |

Rules:
- **Gold means selected or current.** Don't use it for decoration.
- **Hit and miss colours mean a result.** A failed save is `--warn`, not `--miss`.
- **Colour never carries meaning alone** (WCAG 1.4.1): pair it with text (`Target met`, `▲4`, `Not met`).
- New colours go in as tokens in the Look block, with a dark-surface contrast check.

## 2. Type

There are two faces, loaded in `index.html`: **Barlow** for text, and **Barlow Condensed** (`--display`) for headings, labels, numbers and the primary button.

| Role | Size / weight | Where |
|---|---|---|
| App title | 26 display 700 | `header.top h1` |
| Section / day title | 28 display 700 | `h2`, `.dayname` |
| Big number | 24–28 display 700, `tabular-nums` | `.stat b`, `.gstats b`, ring numbers |
| Body | 17 / 1.35 | `body`, buttons |
| Secondary | 15 | `.empty`, `.notice`, most `.m` lines |
| Small | 14 / 13 / 12 | `.gwarn`, captions, form labels (12 is the floor) |
| Section label | 14 display 600, uppercase, +.12em | `.label` |

Rules:
- **Don't add new sizes.** Pick the nearest role above (HIG: a few clear levels beat many close ones).
- **Numbers that change or line up use `font-variant-numeric:tabular-nums`.**
- **Only section labels are all caps.** Write sentences in sentence case.
- **Nothing below 12px,** and 12px is only for form labels and badge text.

## 3. Layout and spacing

- **Single column,** `.wrap` `max-width:680px`, centred. iPad gets the same column, not a new layout.
- **Safe areas:** the body already pads `env(safe-area-inset-*)`. Keep fixed things (tab bar) inside them.
- **Spacing steps:** 4 · 6 · 8 · 10 · 12 · 14 · 18 · 22 px. The gap between sections is 22, inside a card it's 12, and chips sit 6 apart.
- **Radii:** cards, days, stats and the ring panel are 22. Inputs are 14, buttons and segments are pills (999), and the tab bar is 36. Don't introduce other radii.
- **No horizontal scroll on the page.** Wide tables go in `.scroll`. The test harness flags overflow.
- **A form is a `.gform` 3-column grid.** Use `label.wide` for full-width fields. Put the fields people use most first and fold the rest under `<details class="gmore">More stats</details>` (Material: progressive disclosure).
- **Secondary sections fold** with `details.sect` (chevron rotates on open).

## 4. Touch and controls

HIG and WCAG 2.5.8 set the size:
- **Every tappable thing is at least 44 × 44 px.** `button` is 44 tall, `.small` 42, and the primary button 50. Don't shrink targets to fit more in. Wrap them instead (`.seg` wraps).
- **Keep 6px or more between neighbouring targets.**
- **Choose from a few options with `.seg` / `.checklist`.** The selected option is `.on`: brand fill and gold border. Never use a dropdown for fewer than about 6 options.
- **One `button.primary` per screen,** for the main action (Start pen, Save). Everything else is a plain or `.ghost` button.
- **Destructive actions** (delete a pen, remove a player) need a confirm step and are never the primary button.
- **Focus:** keep the `:focus-visible` outline (2px `--intent`). Never remove outlines.
- **Inputs** get a visible label (form labels sit above the field; a placeholder alone isn't a label), `inputmode` where numeric, and a sensible `min` / `max`.

## 5. States every screen needs

- **Empty:** a `.empty` line that says what will appear and how to add it ("Saved pens show here. Start a pen above…").
- **Loading / offline:** the app works offline through the outbox. Never block on the network, and never show a spinner for a local save. Say "Saved", and sync quietly.
- **Needs doing:** `.gwarn` / `.notice` in `--warn`. Say what's missing and why it matters, in one line ("Add the pitch count: the game isn't logged until it's in.").
- **Error:** inline, next to the field or button, in plain words, saying how to fix it. Never use `alert()`.
- **Success:** a short inline confirmation with the key facts ("Saved: 28 pitches on Tue, 29 Dec."). Remove or replace it on the next action.
- **Hidden cards:** if a card's contents are all hidden, hide the card too. No empty tiles.

## 6. Motion

Motion uses the tokens in `app.css` (`--duration-*`, `--ease-*`, `--distance-*`, `--blur-small`). These follow the transitions.dev scale, and the `transitions-polish` skill audits them.
- **Everything animated sits inside `@media (prefers-reduced-motion:no-preference)`.** Reduced motion means none.
- **Opens are 250ms `--ease-smooth-out`; closes are quicker (150ms).** Rings and big numbers can use 500ms.
- **Animate `transform` and `opacity` only,** never layout.
- **Motion marks a change the user made or needs to notice.** Nothing loops and nothing plays on idle.
- **Nothing moves over the strike zone during a live pen.**

## 7. Words

- **Plain and short,** like a coach talking: "Log this bullpen", "Not used", "Pitched", "More stats". Avoid jargon the players don't use.
- **Sentence case.** Verbs on buttons. No exclamation marks. No emoji in UI text.
- **Dates:** `en-AU`, with weekday and day ("Tue, 29 Dec").
- **People are names only. Never show an email address** (CLAUDE.md).
- **Coach lists describe the problem and the date** ("Sam Lee: no bullpen logged for Tue, 29 Dec").

## 8. Accessibility checks (WCAG 2.2 AA)

- **Text contrast is at least 4.5:1, and large text or icons 3:1.** Current tokens on `--surface` are: ink 15.2, muted 6.8, gold 8.0, warn 9.7, miss 6.6, hit 9.9, intent 8.7, ink on brand 12.8. Check any new pair.
- **Icon-only buttons** get an `aria-label`. The SVG icons stay `aria-hidden`.
- **Tables** use real `<th>`, and the tappable rows are reachable by keyboard.
- **The page works at 200% text zoom** without clipping the header or tab bar (they ellipsise).

## 9. Before you ship a UI change

1. It uses tokens, existing sizes and existing components. It adds nothing that looks new unless it's recorded here.
2. Targets are 44px or more, contrast is checked, and the motion is gated.
3. Empty, offline and error states are written.
4. It has been walked as a player (U16 P, U18 TWO, U16 POS) and as a coach at iPhone width, with no overflow and no console errors.
5. `VERSION` in `sw.js` is bumped (CLAUDE.md), and `sheet_group()` is updated if saved data changed.
