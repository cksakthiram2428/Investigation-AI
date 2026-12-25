# ML debugging
Log locally, inside the database only: language, chosen tool, arguments, row count, verifier result, latency.

Find the first failing stage:
| Stage | Symptom | Action |
|---|---|---|
| Parsing | answer matches the table but not the file | fix parser, not prompt |
| Tool choice | wrong analysis | sharpen tool descriptions, add examples, check overlapping tools |
| Arguments | wrong number or date range | schema validation; resolve "last month" in code |
| Follow-up | loses the subject | inspect case state and summary |
| Query | right arguments, wrong result | unit test the SQL |
| Writing | unsupported number or citation | verifier rule; lower temperature; template sentence |
| Tamil/Tanglish | misread intent or poor wording | compare by language; add glossary of telecom, bank, legal terms |

Performance: check quantisation, context length, thread count, swapping; turn thinking mode off.
Never tune on the held-out set. Record model hash and prompt version with every result.
