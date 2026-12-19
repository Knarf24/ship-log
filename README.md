# Ship Log

Turns a GitHub repo's recent work into a build-in-public post you can trust.

**Live demo:** https://knarf24.github.io/ship-log/ . Read a public repo, see the angle and the numbers, then paste a draft to check it. It runs in your browser with the same code as the command line, so it needs no key and no server. GitHub allows 60 anonymous requests an hour per visitor, and the page reads the newest 30 commits at most.

Steps done so far: 1 (facts extractor), 2 (angle picker), the checking part of 4 and 5, and 6 (story cards). Six in all.

**Step 1, the facts extractor.** It reads a repo's commits, merged
pull requests and releases for a time window, then works out the numbers
(commits, active days, lines changed, most-touched files) with plain code.
No AI is involved at this stage.

```bash
node src/cli.js Knarf24/gesture-kiosk --since 2026-12-01
```

Set `GITHUB_TOKEN` if you hit the unauthenticated rate limit (60 requests an hour).

**Step 2, the angle picker.** Tags each commit by its message (fix, cleanup or
feature), then picks the angle: Bug Hunt, Cleanup or Shipped. A tag wins when it
covers more than half the commits. With no majority, a published release means
Shipped, and otherwise the newest commit decides. It uses keyword rules only, so
the same facts always give the same answer.

**Writing and checking a post.** There is no AI inside the tool yet.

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

**The story cards.** Seven cards from the same checked facts, each with its own
layout, in a paper "ship's log" style: a cover, a commits-per-day chart, the
biggest changes, where the work went, the story as a timeline, a developer type,
and a 1200x630 summary for link previews. The developer type comes from rules
(Night Owl, Burst Coder, Steady Builder, Bug Hunter, Tidier or Shipper) and shows
the numbers that decided it. A test runs every number and date the cards compute
through the post checker, so a card can never show something the post could not.

```bash
npm install playwright && npx playwright install chromium            # once
npm run card -- Knarf24/gesture-kiosk --tz America/New_York          # writes out/gesture-kiosk/*.png
npm run card -- Knarf24/gesture-kiosk --only cover,rhythm            # just some cards
```

Set `CHROME_PATH` to use a browser you already have. `--tz` makes days and hours
follow your time zone instead of UTC. It also applies to `facts`, `brief` and
`check`, so dates in your post and on the cards agree. Commit messages and file
names are copied as written, so any digits in them are not counted as claims.

The demo page is built from `site/` plus the shared modules in `src/` by
`npm run build:site`, and published by the "Deploy live demo" workflow. Tests
guard against those modules using anything a browser does not have.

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
- "Active days" counts distinct UTC dates, so a late-night commit can land on
  the next day.
