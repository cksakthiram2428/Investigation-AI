# Traceability: all mandatory requirements

| ID | Requirement | Skill | Test | Status |
|---|---|---|---|---|
| FR-1.1 | Login required | backend-rbac | route without session is rejected | Backend done |
| FR-1.2 | IO and Administrator roles | backend-rbac | both roles created | Backend done |
| FR-1.3 | Backend permissions; admin barred | backend-rbac | permission matrix | Backend done for existing routes |
| FR-1.4 | Hashed passwords, idle app lock | backend-rbac, uiux-design | idle gives 423 | Backend done, UI pending |
| FR-2.1 | Case fields | case-management | create case | API done |
| FR-2.2 | One manually chosen folder | case-management | no auto case or folder | Pending |
| FR-2.3 | List, status, reopen history | case-management | history restored | List API done |
| FR-2.4 | Separate chat; cross-case matches cited | case-management, cited-chat | no chat leakage | Pending |
| FR-3.1 | Scan and type files | evidence-integrity | mixed folder | Pending |
| FR-3.2 | Inventory then wait | evidence-integrity, uiux-design | nothing parsed | Pending |
| FR-3.3 | Confirm and select subset | record-parsing | only selected parsed | Pending |
| FR-3.4 | Detect record type, allow correction | record-parsing | override kept | Pending |
| FR-3.5 | Skip bad files with reason | record-parsing | batch continues | Pending |
| FR-4.1 | SHA-256 on first read | evidence-integrity | known hash | Pending |
| FR-4.2 | Originals read-only | evidence-integrity | hashes unchanged | Pending |
| FR-4.3 | Report metadata and disclaimer; letters differ | document-generation | content check | Pending |
| FR-4.4 | Generated docs hashed and versioned | document-generation | regenerate keeps old | Pending |
| FR-5.1 | CDR parsing with metadata lines | record-parsing | fixtures | Pending |
| FR-5.2 | IPDR parsing | record-parsing | fixtures | Pending |
| FR-5.3 | CAF fields | record-parsing | fixtures incl. PDF | Pending |
| FR-5.4 | Bank statements, many layouts | record-parsing | balance check | Pending |
| FR-5.5 | Row-level source link | record-parsing | citation resolves | Pending |
| FR-5.6 | Import summary and rejects | record-parsing | counts reconcile | Pending |
| FR-7.1 | Desktop chat | cited-chat, uiux-design | end to end | Pending |
| FR-7.2 | Tamil, English, mixed | cited-chat, model-eval | language set | Pending |
| FR-7.3 | Data-grounded and cited | cited-chat | verifier | Pending |
| FR-7.4 | Say when absent | cited-chat | refusal set | Pending |
| FR-7.5 | Follow-ups | cited-chat | last month case | Pending |
| FR-8.1 | Number profile | analysis-correlation | ground truth | Pending |
| FR-8.2 | Frequency and ranking | analysis-correlation | ground truth | Pending |
| FR-8.3 | Call-bank and IP correlation | analysis-correlation | planted pairs | Pending |
| FR-8.4 | Forwarding, night, spikes | analysis-correlation | planted patterns | Pending |
| FR-8.5 | Credit-debit, round amounts | analysis-correlation | planted patterns | Pending |
| FR-8.6 | Indicators, not guilt, cited | analysis-correlation | wording check | Pending |
| FR-9.1 | Next steps | analysis-correlation | rules fire | Pending |
| FR-9.2 | Step states finding and record | analysis-correlation | citations present | Pending |
| FR-9.3 | Case summary | analysis-correlation | sections complete | Pending |
| FR-10.1 | Legal only on request | cited-chat | unprompted set | Pending |
| FR-10.2 | Advisory, tied to facts | cited-chat | label present | Pending |
| FR-11.1 | Chat stored per case in PostgreSQL | cited-chat | restart restores | Pending |
| FR-11.2 | Summaries beyond context | cited-chat | long history | Pending |
| FR-11.3 | No cross-case memory | cited-chat | leakage test | Pending |
| FR-12.1 | Documents via chat | document-generation | Tamil and English request | Pending |
| FR-12.2 | Officer templates stored and reused | document-generation | reuse | Pending |
| FR-12.3 | No unfilled placeholders | document-generation | missing field asked | Pending |
| FR-12.4 | PDF, DOCX, plain-text email | document-generation | formats open | Pending |
| FR-12.5 | Never send email | document-generation | no send path | Pending |
| FR-12.6 | Separate versioned output folder | document-generation, evidence-integrity | rescan excludes | Pending |
| FR-13.1 | Log all listed actions | security-audit | one event per action | Auth and case events done |
| FR-13.2 | Append-only audit | security-audit | update/delete fail | Done at database level |
| FR-13.3 | Admin view and export | security-audit | export | API done |
| FR-14.1 | Desktop app, local PostgreSQL | offline-packaging | clean install | Pending |
| FR-14.2 | Local model, no external calls | offline-packaging | network capture | Pending |
| FR-14.3 | Works offline | offline-packaging | network off | Pending |
| FR-15.1 | Team selects and tests model | model-eval | benchmark report | Pending |
| FR-15.2 | Record model, licence, components | model-eval | model card | Pending |
| FR-15.3 | Tasks in Tamil, English, mixed | model-eval | per-language scores | Pending |
| FR-15.4 | Case data only, cited | cited-chat | verifier | Pending |
| FR-15.5 | Rules in prompts and checks | cited-chat | tests bypass UI | Pending |
| FR-15.6 | No auto-training; anonymised export | security-audit | no identifiers remain | Pending |
| FR-15.7 | Lawful or synthetic data | model-eval | data record | Pending |
| FR-15.8 | No external training; self-contained | offline-packaging | offline install | Pending |
| FR-15.9 | Version and hash, audited | offline-packaging | audit shows version | Pending |
| FR-15.10 | Model documentation | model-eval | review | Pending |
| FR-15.11 | Held-out evaluation | model-eval | report | Pending |
| FR-15.12 | State minimum hardware | model-eval | benchmark on it | Pending |
| NFR-Performance | 100k CDR in minutes; queries in seconds | record-parsing | load test | Pending |
| NFR-Reliability | Failures isolated; jobs resumable | record-parsing | kill and restart | Pending |
| NFR-Usability | Plain Tamil and English | uiux-design | native and officer review | Draft strings only |
| NFR-Security | Encryption where supported; no remote access; no case data in logs | security-audit | disk, port and log checks | Pending |

## Optional
| ID | Requirement | Skill |
|---|---|---|
| FR-6.1 | Mark "needs OCR" | ocr |
| FR-6.2 | Local, officer-initiated, confidence | ocr |
| FR-6.3 | Stored separately and labelled | ocr |
| FR-6.4 | Low confidence review | ocr |
| FR-6.5 | Answers label OCR | ocr |
