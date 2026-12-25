# R&D 1: local model

**Question:** which model handles Tamil, English and mixed tool selection on a 16 GB CPU laptop?

| Candidate | Why test it | Approx. download |
|---|---|---|
| Qwen3.5 9B | recommended for 16 GB; broad language claim | 5.6-6.6 GB |
| Gemma 4 12B | strongest that fits 16 GB; tight | 7-8 GB |
| Gemma 4 E4B | faster fallback | 4.6-6.6 GB |
| Qwen3.5 4B | 8 GB fallback | 2.7-4 GB |

Public guides (late 2026) list these as Apache 2.0. None of those guides measures Tamil investigation language, so treat quality as unknown. Verify each licence and file size on the model's own page before recording it.

**Method:** 150 prompts (50 English, 50 Tamil, 50 Tanglish). Measure tool accuracy, argument accuracy, refusal accuracy, Tamil fluency (rated by a native speaker), time to first token, tokens per second, peak RAM. Test at Q4 and Q5/Q8, thinking mode off.

**Decide:** highest tool+argument accuracy that meets latency. Record name, version, licence, SHA-256.
