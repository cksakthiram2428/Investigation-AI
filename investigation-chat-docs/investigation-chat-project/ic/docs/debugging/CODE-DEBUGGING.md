# Code debugging
1. Reproduce with synthetic data; note version and steps.
2. Read the full traceback; write a failing test.
3. Find the layer: UI, API, permission, parser, database, job.
4. One change at a time; then `make test lint`.

| Symptom | Check first |
|---|---|
| 403 on every call | launch token header |
| 423 | session idle or locked; unlock |
| 401 after correct password | temporary block after 5 failures, or disabled user |
| psycopg returns bytes, Tamil breaks | database not UTF8 |
| Numbers like 9.19E+11 | identifier read as number |
| Dates swapped | DD/MM vs MM/DD per source layout |
| Audit chain broken | manual edit or restore; preserve the database, do not repair |
| Slow queries | EXPLAIN ANALYZE; index (case_id, caller, started_at) |
| Slow import | use COPY, one transaction per file |
| Job stuck after restart | checkpoint in `jobs` |
