# Design

A calm status board for people waiting on a green card. They open it anxious, on a phone, and want two answers: **did anything change**, and **how long is left**. Everything on screen serves one of those or gets out of the way.

The values live in the tokens at the top of [`src/styles.css`](src/styles.css). This file holds the reasons.

## Screens

| Tab | Answers | Route |
|---|---|---|
| **Timeline** | What changed, where each person is in line, where each case stands | `/` |
| **Bulletin** | How any cutoff has moved since 2015, by category and country. Works with no case | `/bulletin/…` |
| **Settings** | The refresh bookmark, notifications or backups, manual import | `/connection` |

With nobody tracked yet, the Timeline is one field and two ways to look around first.

## Rules

- **Lead with the answer in words.** "About 2–3 months to go" is the headline. The chart and the numbers under it are there to be checked, not decoded. Past two years, count in years.
- **Say a thing once.** One fact, one place. If two people share a queue, the second card says so instead of repeating the first. Before adding a sentence, look for the label, number or position that would make it unnecessary.
- **Lime means "yours".** Your date on a chart, the stage a case is at, the main button, and the one callout that needs you (`.callout-todo`). Every other callout is neutral. If everything glows, nothing is urgent.
- **Green, amber and red are news about a case or a cutoff**, never decoration, and always with a word or an arrow beside them.
- **Depth comes from three surfaces** (background, panel, raised), not from borders or shadows. Don't nest a fourth.
- **A value never wraps into its own footnote.** The date goes on one line and "239 days ago" goes under it (`.fact-note`).
- **Nothing moves by itself.** Motion answers a tap or draws a chart once. No loops: a pulsing light on a two-year wait is noise. Reduced motion turns it all off.
- **Never sound surer than the data.** An estimate names its basis and its confidence. An unknown says so.
- **Ask before deleting, in the app's own sheet**, with a button that says what it does and the focus on Cancel.

## Words

Plain and short. Name things the way USCIS letters do ("biometrics appointment", "priority date"), and turn internal codes into sentences in `shared/lifecycle.ts`. A button is a verb: "Mark as read", "Delete case". Warn only where someone could lose data or miss a deadline.

## Checks before a change ships

Phone first (390 px), then 320 px and desktop. Try a long name, two people sharing a date, a 14-year wait, a date that is current, an unavailable month, and an empty tracker. Buttons and rows are at least 44 px tall, inputs are 16 px, and everything works from the keyboard.
