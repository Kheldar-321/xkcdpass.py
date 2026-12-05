# Roadmap

## Phase 1 — Python security and cleanup (complete)
## Phase 2 — Dictionary expansion (complete)
## Phase 3 — Browser generator (existing formats complete; custom random generator pending)
- Seven fixed formats: STD, ALT, WSE, STR (ten results each); 64 alphanumeric, 64 ASCII, 128 ASCII (five results each).
- Web Crypto unbiased sampling; no server processing, telemetry or third-party scripts.
- Expanded default, original selectable; import local text lists, merge or custom only, deduplicate, validate, report eligible counts and entropy, export and clear.
- Session-only custom data by default; optional browser-local persistence.
- Copy controls, theme, responsive interface, GitHub Pages.
- Add a full-width Custom Random Password Generator immediately after WSE/STR and before ALNUM64/ASCII64. Length slider 8–128 inclusive, default 32; uppercase/lowercase letters always enabled, independently toggle numbers and symbols (both enabled by default). Automatically generate five results on initial display, when the length slider adjustment is committed (not continuously while dragging), and immediately when either toggle changes. Provide a Refresh Passwords button to regenerate five results without changing settings. Use unbiased Web Crypto sampling from the selected alphabet; update entropy based on length and alphabet size. Toggles allow characters rather than guaranteeing their presence. Use full-width wrapping password rows, entropy and Copy underneath, and subtle dividers as in the long-password panels. Preserve existing seven formats and layout. Add automated tests for boundaries, toggles, result count, entropy, and browser controls; deploy and review before Phase 4.
## Phase 4 — Portable Windows x64 GUI
- Standalone EXE, no installer or Python prerequisite; same eight formats and result counts (including custom random generator with matching controls and automatic refresh behavior) and secure randomness.
- Bundled and local dictionaries, optional HTTPS download from repository with trusted release checksum verification, offline fallback.
- Separate personal word lists, merge or custom only, export; portable settings beside EXE; no password storage by default.
## Phase 5 — Testing, packaging and deployment
- Browser/Windows parity, offline/import tests, security review, release ZIP and checksums, documentation, credits and licenses.
