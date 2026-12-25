# R&D 5: OCR, templates, legal

**OCR (optional):** test Tesseract on 20 synthetic Tamil/English scans at 200 and 300 dpi. Start review threshold at 80 and tune. Store output separately.

**Templates:** officers will supply ordinary DOCX files. Detect blanks and placeholders, let the officer map them to case fields once, save the map. Block generation while any field is empty. Test Tamil fonts in PDF output and bundle an open Tamil font.

**Legal:** keep a curated file of provisions (act, section, short description, verified_by, date). The model only selects from it. Get the text from official sources and have someone legally qualified check it.

**Anonymiser:** consistent pseudonyms for names, numbers, accounts, IDs, addresses and IPs, including inside narrations; admin previews before export.
