# DESIGN -- decisions and rationale

## D1. Two parser copies (server + frontend)

The browser handles voice intent locally for sub-100ms latency
(critical for accessibility). The server copy gives us a wire-
testable contract (`/api/voice/parse`) for the regression suite
and for any future non-browser clients.

Trade-off: two implementations to keep in sync. We mitigate
by sharing the exact regex set; CI runs both via vitest.

## D2. Filesystem JSON, no DB

For a single-user local tool, SQLite-or-equivalent is over-
engineering. JSON files compose with `cat`, `jq`, `cp`, and
backup tools natively. The dollar of complexity buys nothing.

## D3. Vault: AES-256-GCM with scrypt

GCM gives authenticated encryption. Tampering raises on
decrypt, so a corrupted file is detectable. Scrypt makes
brute-force expensive even with a known passphrase scheme.

Salt is random per-machine on first launch and persisted next
to the vault. Without the salt + passphrase, the file is
useless even on the same machine.

## D4. Express 4 (not Fastify, not Hono)

Express 4 has a 12-year stability record and well-understood
error semantics. Bundle weight does not matter here -- this
runs server-side.

## D5. docx library over docxtemplater

`docx` builds documents programmatically; we never load
templates that the user might tamper with. Output is
deterministic from JSON.

## D6. Yujin Design System via single token file

`src/styles/tokens.css` carries every color, spacing and
typography decision. Component CSS references these via
CSS custom properties. The acceptance auditor can grep for
hex/rem/px outside `tokens.css` to detect drift.

## D7. NAC-3 attributes on every interactive element

`data-nac-id` follows `yuemail.<area>.<element>`. Area is one
of `toolbar`, `topbar`, `doc`, `signature`, `email`, `voice`,
`inbox`, `settings`. This lets future Yujin tooling drive the
UI via NAC verbs without HTML knowledge.

## D8. ARIA polite region wiped + delayed re-write

Screen readers ignore repeated identical strings. We blank
the polite region and rewrite after 30 ms so the same
notification ("Documento nuevo", repeated) is re-announced.

## D9. Mic on-demand

The microphone is OFF by default. The toolbar button (also
voice `encender microfono`) flips it on. We trade discoverability
for privacy; the user never has surprise listening.
