# Skills and plugins navigation

## Project skills (`.claude/skills/`)
| Task | Skill |
|---|---|
| Login, roles, routes | backend-rbac |
| Cases, cross-case | case-management |
| Scan, hash, output folder | evidence-integrity |
| CDR/IPDR/CAF/bank | record-parsing |
| OCR | ocr |
| Chat, citations, legal, memory | cited-chat |
| Patterns, next steps | analysis-correlation |
| Letters and reports | document-generation |
| Audit, anonymise, network | security-audit |
| Screens and strings | uiux-design |
| Bugs | code-debugging |
| Model problems | ml-debugging |
| Benchmarks, model card | model-eval |
| Installer, offline | offline-packaging |

Claude Code reads `.claude/skills/`. For agents that read `.agents/skills/` (such as Codex): `mkdir -p .agents && cp -r .claude/skills .agents/`. Edit only the `.claude` copy.

## Optional plugins (development machine only)
Run inside Claude Code:

    /plugin install superpowers@claude-plugins-official
    /plugin install frontend-design@claude-plugins-official
    /plugin marketplace add anthropics/skills
    /plugin install document-skills@anthropic-agent-skills

| Plugin | Use for |
|---|---|
| superpowers | planning, test-first and debugging workflow |
| frontend-design | UI work; our UI-SPEC overrides it |
| document-skills | DOCX/PDF handling during development |

Commands were taken from public guides in December 2026 and not run here. Read a plugin before installing: it can run code. Never give any agent or plugin real case data.
