# R&D 4: evaluation (FR-15.11)

Data: synthetic cases from the generator with planted patterns; keep a held-out seed unused during prompt tuning.

| Metric | How |
|---|---|
| Answer accuracy | compare with ground truth |
| Citation correctness | cited rows reproduce the claim |
| Refusal accuracy | questions whose answer is absent |
| Fabrication rate | unsupported identifiers or numbers / answers |
| Language quality | native rating 1-5 for Tamil, English, mixed |
| Latency | median and p95 on reference hardware |

Include adversarial rows, such as instructions hidden in a bank narration. Report model version, hash, hardware and date.
