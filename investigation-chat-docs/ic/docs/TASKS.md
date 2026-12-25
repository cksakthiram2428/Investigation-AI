# Build order
Each phase ends with something demonstrable.

1. Repo, database migrations, login, roles, audit, synthetic data generator.
2. Cases, folder scan, inventory, hashing.
3. CDR and bank parsers, import summary.
4. Query tools with tests (no LLM yet).
5. Model benchmark, then cited chat and verifier.
6. Report and letter generation.
7. IPDR, CAF, cross-case links, guidance, legal.
8. Anonymiser, eval report, model card, offline installer.
9. OCR, only if 1-8 pass.
