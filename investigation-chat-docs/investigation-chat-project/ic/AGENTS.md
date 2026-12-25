# Agent instructions

## Project
Local, offline desktop app for police investigation. Requirements: `docs/PRD.md`. Design: `docs/TRD.md`. FR numbers in code, tests and commits refer to the organisers' document.

## Hard rules
1. No external network calls at runtime: no CDNs, web fonts, telemetry, update checks or cloud APIs. Services bind to 127.0.0.1 only.
2. Evidence folders are read-only. Never write, rename, move or delete there.
3. Hash raw bytes (SHA-256) before any processing.
4. The LLM never computes counts, totals, rankings or dates, and never writes SQL. It calls typed query tools.
5. Every factual answer cites case, file, row or page. No data means saying so.
6. Legal provisions appear only when the officer asks, marked advisory.
7. Findings are indicators to verify, never conclusions of guilt.
8. Permissions are enforced in the backend. Admin cannot chat, parse or generate.
9. No case data in log files. Only synthetic data in the repo, tests and demos.
10. Every query is scoped by the owning officer and case.

## Stack
Tauri 2, React + TypeScript, Python 3.12 (FastAPI), PostgreSQL, llama.cpp server.

## Layout
    app/            React UI
    src-tauri/      desktop shell
    core/           Python: api, auth, audit, intake, parsers, queries, chat, docs
    core/tests/
    data/synthetic/ generators and fixtures
    models/         model files (not committed)
    eval/           question sets and reports

## Commands
Create these scripts first and keep them working: `make setup`, `make dev`, `make test`, `make lint`, `make eval`, `make package`.

## Working method
- One FR group per change. Write the test first for parsers, queries and permissions.
- Run `make test lint` before calling a task done, and report what failed.
- Ask before adding a dependency. Check its licence (no AGPL).
- If a requirement is ambiguous, record it in `docs/rnd/open-questions.md` rather than guessing.

## UI
Plain Tamil and English labels, strings in `app/src/i18n/`. No gradients, emoji icons, pill buttons or decorative animation.

## Skills
Read the matching `.claude/skills/<name>/SKILL.md` before working in that area.
Skill map: `docs/SKILLS-NAVIGATION.md`. Status of each requirement: `docs/TRACEABILITY.md`.
