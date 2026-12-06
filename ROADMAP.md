# Roadmap

## Phase 1 — Python security and cleanup (complete)

The command-line generator uses secure randomness and has automated Python tests.

## Phase 2 — Dictionary expansion (complete)

The original and expanded dictionaries ship with the project.

## Phase 3 — Browser generator (complete and deployed)

The [live generator](https://kheldar-321.github.io/xkcdpass.py/web/) displays five passwords in each of six sections.

| Section | Controls and behavior |
| --- | --- |
| Standard | Three capitalized words with separators, digits, and symbol padding. |
| Alternate | Three capitalized words joined without delimiters. |
| Windows Server Essentials | Two words with digits and symbols, padded to 16 characters. |
| Strict 56bit | Shows a warning when the selected dictionary falls below the 56-bit target. |
| Custom Random Password Generator | Length slider from 8 to 128 characters, default 32. Uppercase and lowercase letters are always enabled. Numbers and symbols have independent toggles, both on by default. Results refresh when a slider adjustment finishes or a toggle changes. |
| XKPasswd-style Passphrases | Configurable word count, word lengths, capitalization, separators, digits, and padding. Users can apply settings, reset to defaults, or remember applied settings in this browser. |

- The browser generates passwords locally using unbiased Web Crypto sampling. Each section has its own refresh control and each password has a copy button. The header can refresh all six sections.
- Expanded is the default dictionary. Users can select Original, import and validate personal word lists, combine and deduplicate lists, export the active dictionary, or clear personal words. Remembering personal words and remembering passphrase settings are separate opt-ins.
- Each section shows a blind guessing estimate based on the enabled characters and password length, plus a minimum entropy estimate assuming the attacker knows the scheme. Space padding is labeled, and an unsuccessful settings submission clears stale passwords and statistics.

## Phase 4 — Portable Windows x64 app (next)

- Build a standalone EXE that runs without an installer or a separate Python installation.
- Match the six browser sections above with five results each, secure random generation, and the same defaults, settings, refresh behavior, copy controls, and entropy estimates.
- Bundle the dictionaries for offline use. Support local imports and optional dictionary downloads over HTTPS from the repository, verified against a trusted release checksum. Fall back to a local dictionary when offline.
- Keep personal lists separate, support merging or personal-only generation, and allow export. Store portable settings beside the EXE. Generated passwords are never saved by default.

## Phase 5 — Testing, packaging and deployment (partially complete)

- [x] Automate Python, web generator, and Chromium integration tests, including browser dictionary imports and settings.
- [x] Gate GitHub Pages deployment on the generator and browser tests.
- [ ] Verify Windows behavior against the browser across all six sections, including generation rules, settings, and entropy calculations.
- [ ] Test Windows offline operation, personal dictionary imports, and checksum verification for downloaded dictionaries.
- [ ] Complete the Windows release security review and prepare user documentation, credits, and license notices.
- [ ] Package the portable Windows release ZIP and publish its checksums.
