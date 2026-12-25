# Product Requirements Document

## 1. Problem
Officers manually read CDR, IPDR, CAF and bank files to find links. This is slow, errors are easy, and case data cannot be sent to cloud AI.

## 2. Goal
An officer can go from a folder of records to cited findings and a ready letter, fully offline.

## 3. Users
| Role | Can | Cannot |
|---|---|---|
| Investigating Officer (IO) | manage own cases, parse, chat, generate documents | manage users, view audit log |
| Administrator | manage users, view/export audit, anonymise exports, install model updates | chat, parse, generate, alter audit log |

## 4. Main flow
Log in > create case > select folder > review inventory > confirm files > parse > read import summary > ask questions > "what next?" > generate notice from a template > export.

## 5. Features and acceptance
| Area | FR | Accepted when |
|---|---|---|
| Access | 1.1-1.4 | Hashed passwords; backend rejects wrong role; app locks after 30 min (configurable) |
| Cases | 2.1-2.4 | Crime no., date, station, district, description; one manually chosen folder; history restored; shared identifiers across own cases shown with sources |
| Intake | 3.1-3.5 | Inventory with type, size, status; nothing parsed before confirmation; type correctable; bad files reported and skipped |
| Integrity | 4.1-4.4 | Hash before parsing; originals untouched; reports carry hashes and disclaimer; letters/emails do not; documents versioned |
| Parsing | 5.1-5.6 | CDR, IPDR, CAF, bank; every row traceable; rejected rows listed with reasons |
| OCR (optional) | 6.1-6.5 | Officer-initiated; confidence per page; low confidence reviewed before use; answers label OCR |
| Chat | 7.1-7.5 | Tamil, English, mixed; cited; refuses when absent; follow-ups work |
| Analysis | 8.1-8.6 | Profile, rankings, time windows, call-bank matching, forwarding, night activity, spikes, rapid and round transfers |
| Guidance | 9.1-9.3 | Each step names the finding and record; case summary |
| Legal | 10.1-10.2 | Only on request; advisory; tied to case facts |
| Memory | 11.1-11.3 | Per case only; summaries beyond context limit |
| Documents | 12.1-12.6 | Officer's template reused; no unfilled placeholders; PDF/DOCX, email as text; separate output folder never rescanned; nothing sent |
| Audit | 13.1-13.3 | All listed actions; append-only; admin export |
| Offline | 14.1-14.3 | PostgreSQL on same machine; works with network disabled |
| Model | 15.1-15.12 | Local, versioned and hashed, documented, evaluated; anonymised export only; no auto-training |

## 6. Non-functional
- Parse 100,000 CDR rows within a few minutes (target: under 2).
- Structured chat queries in seconds (target: first output under 5 s on reference hardware).
- A failed file or page does not stop a batch; long jobs resume after restart.
- No incoming connections from other machines; encrypted at rest where supported.

## 7. Scope
**Demo core:** access, cases, intake, hashing, CDR and bank parsing, cited chat, analysis, one letter and one report, audit.
**Then:** IPDR, CAF, cross-case links, guidance, legal, anonymiser.
**Stretch:** OCR.
All non-OCR items are mandatory for acceptance, so "Then" is sequencing, not optional.

## 8. Success measures (proposed targets)
- 100% of factual answers carry a citation that resolves to the right row.
- 100% of numeric answers match ground truth on the structured test set.
- 0 fabricated identifiers on the test set.
- At least 95% correct refusals when data is absent.

## 9. Risks
| Risk | Response |
|---|---|
| Weak Tamil or Tanglish understanding | benchmark early; fixed intent examples; bilingual UI shortcuts |
| Unknown bank layouts | column-mapping screen saved per layout |
| Slow laptop | smaller model profile; code does the computation |
| Legal hallucination | curated, verified provision file; no free recall |
