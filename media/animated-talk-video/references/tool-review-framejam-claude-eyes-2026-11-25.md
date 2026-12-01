---
title: Safety review and install notes for FrameJam and Claude Eyes
date: 2026-11-25
register: FOR AGENTS
sources:
  - https://github.com/moritzkremb/framejam (commit bc45364, 31 Oct 2026; npm framejam@0.6.0)
  - https://github.com/moritzkremb/claude-eyes (commit a540961, 16 Oct 2026; v0.2.0)
---

Asked by Dominik (25 Nov 2026) after a post by Moritz Kremb, who wrote both tools. This was a quick read of the source, not an audit. Both are MIT.

## FrameJam 0.6.0: timestamped video review over MCP

- It runs locally: a web UI and API on 127.0.0.1:2400, with data in `~/.framejam`. It needs no account.
- **Network, without sign-in:**
  - an npm version check (`registry.npmjs.org/framejam/latest`)
  - a signed catalog of presets and playbooks from `framejam.ai/catalog/v1` (Ed25519-verified; `FRAMEJAM_CATALOG_URL=off` disables it)
  - a whisper model download from Hugging Face, only when transcription is used
- **Network, with sign-in:** the cloud (Convex backend, `app.framejam.ai`) is reached only after `framejam login`, plus `framejam cloud on` or the `share_project` tool, which refuses when no one is signed in. **Never run `framejam login` or `cloud on` for Oxford or study material.**
- The feedback and waitlist forms post to framejam.ai only when the user submits them. No analytics or telemetry was found. The npm package has no install hooks, and its endpoints are a subset of the source's.
- **Weak spot:** the local API has no Host or Origin check. In theory, a malicious page in the browser could read review data from localhost through DNS rebinding. Run it only while reviewing, and keep sensitive renders out of it.
- **Do not use `framejam install`.** It adds a Claude plugin marketplace with **auto-update turned on** in `~/.claude/settings.json`, writes Codex and Cursor configs, and runs `npx skills add -g` across every agent. That bypasses your own skill publishing and lets future versions arrive unreviewed. Its own SKILL.md tells agents to run `framejam install` when its tools are missing; don't.
- **Installed this way instead (25 Nov):**
  - `npm i -g framejam@0.6.0`
  - `claude mcp add -s user framejam -- <fnm node v24.22.1>/bin/node <same>/lib/node_modules/framejam/dist/server/cli.js --stdio`
  - Its skill is not installed. Read `playbooks/explainer/` in the repo for method only.
- Useful method material in the repo, `playbooks/explainer/references/visuals.md`:
  - nothing appears before its word
  - end each scene on a held read
  - one focal point at 40–60% of the frame
  - `power3.out` entrances
  - line boil: turbulence seed swapped 8 times a second on hand-drawn looks
  - one or two scene-change styles
  - labels at least 40 px
  - synthesized sound effects

## Claude Eyes 0.2.0: index a reference video so an agent can study it

- It's a local Python CLI (`eyes`). It uses yt-dlp, ffmpeg, an Apple Vision OCR helper compiled once with swiftc, and optionally whisper.cpp. The cache is local.
- The only cloud path is ElevenLabs transcription, and only with `--transcriber elevenlabs` plus `ELEVENLABS_API_KEY`. Never use it.
- `eyes setup --fix` runs `brew install` for missing tools. `eyes install-skill` copies its skill into `~/.claude/skills` and `~/.agents/skills`; **don't run it** (install skills through your own skills library).
- **Installed this way (25 Nov):** `uv tool install "git+https://github.com/moritzkremb/claude-eyes@a5409613b2bfba96147efbebb6c92b400fe305c8"`.
  - `eyes setup` reports ready.
  - whisper.cpp is not installed (optional; videos with uploaded captions don't need it).
- Use: `eyes index <url or file>`, `eyes search "<thing>" --in REF`, `eyes view REF`. Use it on public reference videos only.

## earshot: not adopted

It describes non-speech audio, its README says it doesn't judge speech, and its critique mode needs a Gemini key, which is outside Gemini's trial roles.
