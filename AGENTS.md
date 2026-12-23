# Rules for AI assistants working on Next Stop

Two assistants work on this repo: Claude Code and Instinct AI. The owner may
give a change request to either one. These rules apply equally to both.

## When the owner asks for a change

- The assistant that was asked makes the change. The other assistant's
  agreement is not needed.
- A change request is also the owner's approval to merge and publish that
  change. Carry it through to the live site: edit, test, push a branch, open a
  pull request, merge it, publish, then check the live result. Do not ask for a
  separate go-ahead.
- Stop and ask only if the request is unclear, a test fails and cannot be fixed,
  or the change would break a rule below.
- Say plainly what changed, what was tested and what was not.
- Never call a change live until the published version has been checked.

## Before starting

- Fetch the latest `main` and start a new branch from it.
- Check open pull requests and recent branches. If the other assistant has
  unmerged work on the same part of the app, tell the owner before editing.
- Never overwrite, revert, force-push or delete the other assistant's work
  unless the owner asks for that.

## Branches

- Claude Code uses `claude/<topic>`. Instinct AI uses `instinct/<topic>`.
- Never commit or push directly to `main`.
- Merge only your own pull request, and only for a change the owner asked for.

## Limits

- Never change deployment configuration, including `_headers`.
- Never add credentials, API keys or tokens.
- Never add fixed personal coordinates, including in tests, comments, commit
  messages or pull requests. Home and Office presets stay on-device only.
- Leave the `.bin` data files alone unless the request is about them.

## Publishing

The live site is the Cloudflare Pages project `next-stop-quick-6g7d`, production
branch `main`. GitHub publishes it: every merge to `main` runs
`.github/workflows/publish.yml`, which uploads the app and then compares every
live file with `main`. Neither assistant uploads by hand.

1. Merge the pull request. That starts the publish.
2. Wait for the "Publish live site" run on the merge commit to pass. Only then
   say the change is live.
3. If it fails, read the run, fix the cause and tell the owner. If the site is
   broken, revert the change on `main` with a new pull request.

The run needs the repository secret `CLOUDFLARE_API_TOKEN`, which only the owner
creates and saves. Never ask for its value, print it or put it in a file. Do not
change the workflow or its scripts unless the owner asks.

Publish only to that project. Do not change its settings or touch any other
project in the account. Every published change must be in `main` first, or the
next publish will erase it.
