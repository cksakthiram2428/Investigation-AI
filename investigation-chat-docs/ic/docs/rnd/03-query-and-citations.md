# R&D 3: preventing fabricated answers

**Design**
1. Model returns only a tool call, constrained by grammar/JSON schema.
2. Code computes; each result carries citation IDs mapped to file and row. Aggregates keep the full list of row IDs behind a count.
3. Tables and numbers are rendered by code. The model adds a short explanation referencing [c1], [c2].
4. Verifier: every number, date, phone, account or IP in the prose must appear in the tool result; every citation ID must exist. On failure, show the table with a fixed template sentence.
5. Empty result: fixed "not found in the records of this case" message in Tamil or English, no model generation.

**Follow-ups:** keep last number, date range and tool in case state, so "and last month?" resolves.

**Open:** compare templated Tamil sentences with model-written Tamil for accuracy and readability.
