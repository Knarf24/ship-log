# Ship Log

Turns a GitHub repo's recent work into a build-in-public post you can trust.

This is step 1 of 6: the **facts extractor**. It reads a repo's commits, merged
pull requests and releases for a time window, then works out the numbers
(commits, active days, lines changed, most-touched files) with plain code.
No AI is involved at this stage.

```bash
node src/cli.js Knarf24/gesture-kiosk --since 2026-12-01
```

Set `GITHUB_TOKEN` if you hit the unauthenticated rate limit (60 requests an hour).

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
