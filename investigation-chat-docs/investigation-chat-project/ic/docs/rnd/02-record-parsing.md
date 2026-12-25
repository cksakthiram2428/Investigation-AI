# R&D 2: record formats

**Question:** how to handle unknown operator and bank layouts without code changes?

**Approach**
- Header row: score the first 50 rows against a synonym list ("A Party", "Calling No", "MSISDN").
- Type: header match plus value patterns; the officer can override.
- Unmapped columns: mapping screen, saved as a layout profile keyed by header fingerprint.
- Bank PDF: table extraction, then check previous balance - debit + credit = balance. Flag every break.

**Traps:** numbers turned into scientific notation by Excel, +91 and leading zeros, DD/MM vs MM/DD, multi-line narrations, repeated page headers, IPv6, carrier-grade NAT (needs public IP, port and time together).

**Experiment:** generate 5 CDR and 5 bank layouts; keep 2 unseen. Target: 100% of valid rows parsed or listed as rejected.

**Need:** anonymised or dummy sample layouts from the organisers.
