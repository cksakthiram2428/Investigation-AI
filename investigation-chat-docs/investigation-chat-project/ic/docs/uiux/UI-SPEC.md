# UI/UX specification

## Style
Neutral light and dark themes, one accent (#1F4E79), 6 px radius, 4/8 px spacing. Body 15 px or larger. Bundled Noto Sans and Noto Sans Tamil. Status is always text plus colour.

## Layout
Left: navigation. Top: case number, language switch, lock button. Centre: work area. Right: source viewer in chat.

## Screens
| Screen | Contents | Key behaviour | FR |
|---|---|---|---|
| Login / Lock | username, password | app locks only itself after idle | 1.1, 1.4 |
| Case list | crime no., status, last activity, New case | own cases only | 2.3 |
| New case | five fields, folder picker | officer chooses folder | 2.1, 2.2 |
| Inventory | name, type, size, status, checkbox | type editable; "Parse selected" asks to confirm | 3.x |
| Import summary | rows read, rejected with reason, warnings | rejected rows viewable | 5.6 |
| Chat | messages, citation chips, table results | chip opens file row/page; OCR label | 7.x, 6.5 |
| Analysis | profile, rankings, patterns, cross-case | "Indicator to verify" heading | 2.4, 8.x |
| Documents | template, missing fields, preview, versions | Generate disabled until complete; no Send button | 12.x |
| Admin: users | add, disable | | 1.2 |
| Admin: audit | list, export, chain status | read only | 13.x |
| Admin: anonymise, model | preview, export; install release | | 15.6, 15.9 |

Admins never see case, chat or document navigation; the backend enforces it regardless.

## Messages
Say what happened and what to do: "File could not be read: password protected. Remove the password from a copy and add it to the folder." Not found: "Not found in the records of this case."
Long jobs show progress, can be resumed, and do not block other screens.
