# Rules for AI assistants working on Next Stop

Two assistants work on this repo: Claude Code and Instinct AI. The owner may
give a change request to either one. These rules apply equally to both.

## When the owner asks for a change

- The assistant that was asked makes the change. The other assistant's
  agreement is not needed.
- Carry the request through: edit, test, push a branch and open a draft pull
  request. Ask first only if the request is unclear or would break a rule below.
- Say plainly what changed, what was tested and what was not.
- A change is live only after it is merged and uploaded. Never call it live
  before then.

## Before starting

- Fetch the latest `main` and start a new branch from it.
- Check open pull requests and recent branches. If the other assistant has
  unmerged work on the same part of the app, tell the owner before editing.
- Never overwrite, revert, force-push or delete the other assistant's work
  unless the owner asks for that.

## Branches

- Claude Code uses `claude/<topic>`. Instinct AI uses `instinct/<topic>`.
- Never commit or push directly to `main`.
- Merge a pull request only when the owner says to merge that one.

## Limits

- Never change deployment configuration, including `_headers`.
- Never add credentials, API keys or tokens.
- Never add fixed personal coordinates, including in tests, comments, commit
  messages or pull requests. Home and Office presets stay on-device only.
- Leave the `.bin` data files alone unless the request is about them.

## Publishing

- The live site is published separately by manual upload. Pushing to this repo
  is not meant to publish anything.
- Upload only from an up-to-date `main`, and only when the owner says to.
- Leave `AGENTS.md` and `CLAUDE.md` out of the upload. They are not app files.
