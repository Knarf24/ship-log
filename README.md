# 🚢 Ship Log

**Live demo:** https://knarf24.github.io/ship-log/

**The problem:** posting about what you build is a good habit, but it's easy to get a number wrong or claim more than you
shipped, and an AI that writes the post for you can make numbers up.

**The app:** turns a GitHub repo's recent work into a build-in-public post you can trust. Read a public repo, see the angle
and the numbers, then paste a draft to check it: any number or date that is **not in the facts** fails. It also makes
**eight share cards** from the same numbers.

It runs in your browser with the same code as the command line, so it needs no key and no server. GitHub allows 60
anonymous requests an hour per visitor, and the page reads the newest 30 commits at most.

> 🔒 **Privacy:** your draft is checked in the browser and the cards are drawn there, so neither is uploaded anywhere.

The plan has six steps. Done so far: step 1 (facts extractor), step 2 (angle picker), step 6 (story cards), and the checking half of steps 4 and 5 (fact sheet and draft checker). Still to come: step 3 and the writing half of steps 4 and 5.

## Tools used

JavaScript (the same modules run in the browser and in Node.js), the GitHub REST API, Playwright for making cards from the
command line, and GitHub Actions with GitHub Pages for the demo.

## How it works

### Step 1: the facts extractor

It reads a repo's commits, merged
pull requests and releases for a time window, then works out the numbers
(commits, active days, lines changed, most-touched files) with plain code.
No AI is involved at this stage.

```bash
node src/cli.js Knarf24/gesture-kiosk --since 2026-12-01
```

Set `GITHUB_TOKEN` if you hit the unauthenticated rate limit (60 requests an hour).

### Step 2: the angle picker

Tags each commit by its message (fix, cleanup or
feature), then picks the angle: Bug Hunt, Cleanup or Shipped. A tag wins when it
covers more than half the commits. With no majority, a published release means
Shipped, and otherwise the newest commit decides. It uses keyword rules only, so
the same facts always give the same answer.

### Writing and checking a post

There is no AI inside the tool yet.

```bash
npm run brief -- Knarf24/gesture-kiosk --since 2026-12-14     # the fact sheet and writing rules
npm run check -- draft.txt Knarf24/gesture-kiosk --since 2026-12-14   # PASS or FAIL
```

Whoever writes the draft (a person, or Claude in a chat) works from the fact
sheet. The checker then reads the draft and fails it if any number or date is
not in the facts. Numbers written as words ("seven") also fail, so they cannot
slip past. Use `--allow 3,4` for numbers that are fine but not in the facts,
such as "Python 3".

What the checker cannot catch: a wrong claim that has no number in it, such as
"I fixed everything". Rounded numbers ("about 4,700 lines") fail on purpose.
Dates are compared in UTC unless you pass `--tz`, so a late-night commit can sit on the next day.

### The cards

Eight formats of the same repo, so you can pick the one you like
and post it: a terminal window (the FRANK.OS look), a tape sleeve, a holo trading
card, an arcade high score, a boarding pass, a receipt, a magazine cover and a
heatmap poster. All are 1080x1350. A wide 1200x630 summary is made too, for link
previews. Every number comes from the repo's commits, and the developer type comes
from rules (Night Owl, Burst Coder, Steady Builder, Bug Hunter, Tidier or Shipper)
that show the numbers behind them. A test runs the text of every card through the
post checker, so a card can never show a number that is not in your data. Cards
have no photo and no made-up score or language stats, because one repo cannot
show those.

```bash
npm install playwright && npx playwright install chromium            # once
npm run card -- Knarf24/gesture-kiosk --tz America/New_York          # writes out/gesture-kiosk/terminal.png, receipt.png, ...
npm run card -- Knarf24/gesture-kiosk --only terminal,receipt        # just some formats
```

Set `CHROME_PATH` to use a browser you already have. `--tz` makes days and hours
follow your time zone instead of UTC. It also applies to `facts`, `brief` and
`check`, so dates in your post and on the cards agree. Commit messages and file
names are copied as written, so any digits in them are not counted as claims.

### The demo page

The demo page is built from `site/` plus the shared modules in `src/` by
`npm run build:site`, and published by the "Deploy live demo" workflow. Tests
guard against those modules using anything a browser does not have.

The page opens with a saved read of this repo (`site/examples/ship-log.json`, taken
Dec 20, 2026 and labelled as saved), so it is never empty and costs no GitHub requests.
A checklist ticks off each step. Tap a day in the commits-per-day chart to filter the
commit list. Pick a card format from the thumbnails to see it large, then press
Download PNG. The draft checker marks each number green (in the facts) or red (not in
the facts) as you type, and "Start from the facts" fills in a draft that passes. The PNG is drawn in the browser by wrapping the card
in an SVG image, so nothing is uploaded anywhere. The fonts (Anton, Inter and
Geist Mono, all under the SIL Open Font License) are bundled in `site/fonts`, so a
card looks the same on every computer. The command line embeds the same files.

## How it fits together

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/architecture/architecture-dark.svg">
  <img src="docs/architecture/architecture-light.svg" alt="Architecture diagram of Ship Log: the GitHub REST API gives commits, pull requests and releases to facts.js; the summary and angle rules turn them into numbers and an angle, which feed the fact sheet, the checker and the cards; a draft written anywhere from the fact sheet goes to the checker for PASS or FAIL; the demo page and the command line run the same code, and GitHub Pages serves the page." width="640">
</picture>

`facts.js` reads the repo once, and everything after it is plain code that the demo page and the command line share. The checker and the cards both use the same numbers, so a post and its image can only show what is in the commits.
Every box is linked to the code it describes in the [interactive version](https://frank-ncube-portfolio.vercel.app/architecture/ship-log.html).
The diagram was made with [Archify](https://github.com/tt-a1i/archify) from `docs/architecture/architecture.archify.json`, checked against commit `a3f63c7`.

## Files

| File | What it does |
|---|---|
| `src/github.js`, `src/facts.js` | Read the repo and work out the facts |
| `src/angle.js`, `src/summary.js` | Pick the angle and turn the facts into numbers |
| `src/brief.js`, `src/check.js` | The fact sheet, and the checker that passes or fails a draft |
| `src/story.js`, `src/cards.js`, `src/formats.js` | The share cards and their eight formats |
| `src/*cli.js` | The command line: facts, brief, check and card |
| `site/` | The demo page, its fonts and the saved example |
| `scripts/build-site.mjs` | Builds the demo page from `site/` and `src/` |
| `test/` | Tests that run offline |

## Why plain code first

Later steps will have Claude draft the post from these facts only, then check
that every number in the draft appears in them. That check only works if the
facts come from code that can be tested, so this part is tested offline:

```bash
npm test
```

## Choices worth knowing

- Uses the GitHub REST API, not GraphQL. Some environments block GraphQL, and
  REST gives the same facts here.
- Merge commits are skipped. They carry no changes of their own.
- "Active days" counts distinct UTC dates unless you pass `--tz`, so a late-night
  commit can land on the next day. The demo page fills in your own time zone.
