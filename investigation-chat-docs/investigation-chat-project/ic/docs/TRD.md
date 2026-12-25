# Technical Requirements Document

## 1. Architecture
    React UI (Tauri window)
          | HTTP on 127.0.0.1, random port, per-launch token
    Python core: auth | intake | parsers | queries | chat | docs | audit
          |                      |
    PostgreSQL (local)     llama-server (local, loopback)
          |
    Evidence folder (read-only)   Output folder (app-managed)

PostgreSQL and llama-server are bundled and started by the app. No separate server machine.

## 2. Stack
| Layer | Choice | Reason |
|---|---|---|
| Shell/UI | Tauri 2, React, TS | small desktop package |
| Core | Python 3.12, FastAPI, Pydantic | parsing ecosystem |
| DB | PostgreSQL | required by FR-11.1, 14.1 |
| Files | csv, openpyxl (read-only), xlrd, pdfplumber | permissive licences |
| OCR | Tesseract (tam+eng) | offline, gives confidence |
| LLM | llama.cpp, GGUF | CPU and GPU |
| Documents | docxtpl (sandboxed Jinja), LibreOffice headless for PDF | officer templates |
| Passwords | bcrypt | FR-1.4 |

## 3. Data model
- users(id, username, pw_hash, role, active)
- cases(id, owner_id, crime_no, incident_date, station, district, description, folder_path, status)
- files(id, case_id, path, sha256, size, detected_type, confirmed_type, status, reason)
- cdr(id, case_id, file_id, src_ref, caller, callee, started_at, duration_s, call_type, imei, imsi, cell_id, tower)
- ipdr(id, case_id, file_id, src_ref, src_ip, src_port, dst_ip, dst_port, public_ip, public_port, start_at, end_at, bytes)
- subscribers(id, case_id, file_id, src_ref, name, relative_name, dob, address, id_type, id_no, iccid, imei, activated_on, operator, circle)
- txns(id, case_id, file_id, src_ref, account, at, narration, debit, credit, balance, mode, counterparty, upi_ref)
- rejects(file_id, src_ref, raw, reason)
- entities(case_id, kind, value_norm, table_name, row_id)  for cross-case links
- messages(id, case_id, role, text, citations, model_version, at); summaries(case_id, upto_message_id, text)
- templates(id, owner_id, path, sha256, field_map); documents(id, case_id, kind, version, path, sha256, author_id, model_version, at)
- audit(seq, at, user_id, machine, action, case_id, file_ref, prev_hash, hash)
- jobs(id, case_id, kind, state, checkpoint)
- model_releases(name, version, sha256, licence)

`src_ref` = sheet/row or page/line. Money is numeric(18,2). Identifiers are text. Times are timestamptz, assumed IST unless the file says otherwise, with the assumption recorded.

## 4. Pipelines
**Intake:** walk folder (skip output folder, do not follow links leaving the folder) > hash > sniff content > inventory > wait.
**Parse:** find header row > map columns > validate > COPY into staging > commit per file > import summary. Resume from the last committed file.
**Chat:** language detect > model picks a tool and arguments (JSON schema constrained) > code runs parameterised query > result rows get citation IDs > model writes short explanation > verifier > render. See `rnd/03`.

## 5. Query tools
number_profile, top_contacts, busiest_days, calls_in_window, first_last_calls, unique_repeat_contacts, call_txn_matches, ip_matches, forwarding, night_activity, spikes, rapid_in_out, round_amounts, cross_case_links, search_rows, case_summary, suggest_next_steps.
`case_id` and `user_id` are injected by the backend, never taken from the model.

Default thresholds (configurable): night 23:00-05:00; call-transaction window 30 min; spike = daily count above mean + 3 SD; rapid in-out = debit of at least 80% of a credit within 60 min; round = multiple of 1,000.

## 6. Security
- Role checks as API dependencies; tests cover every route.
- Audit: app DB role has INSERT and SELECT only, trigger blocks update/delete, hash chain detects outside tampering. A machine administrator can still alter the database; detection is the control.
- Encryption at rest: require disk encryption (BitLocker/LUKS) in the install guide.
- Evidence files are untrusted input: size limits, no macro execution, and text from files is never treated as instructions to the model.
- Loopback listeners only; package tested with the network off.

## 7. Hardware
Proposed minimum: 4 cores, 16 GB RAM, 30 GB free SSD, no GPU. Confirm by benchmark (`rnd/01`).

## 8. Testing
Unit tests per parser with messy fixtures; query results compared with generator ground truth; permission matrix; hash unchanged before and after processing; offline smoke test; 100k-row load test; model eval (`rnd/04`).
Create the database with UTF8 encoding (`-E UTF8 -T template0`).
