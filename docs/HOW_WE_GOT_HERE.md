# HOW_WE_GOT_HERE -- problems faced log

## P1. ASCII-only source code

The SQ-3 rule forbids non-ASCII bytes in .ts/.tsx/.json sources.
The voice parser needs to strip combining diacritics (U+0300 to
U+036F). Fix: use the escape `/[̀-ͯ]/g` in the
regex rather than the literal characters. Verified with `LC_ALL=C
grep -n '[^[:print:][:space:]]'`.

## P2. Voice parser shared between server and frontend

The browser uses `parseVoice` for fast local intent dispatch
(no round-trip). The server also exposes `/api/voice/parse` so
tests and other clients can validate phrases without a browser.
The two implementations live in `server/voice_parser.ts` and
`src/voice/parser.ts`; the regression suite drives the server
copy and the spec contract.

## P3. docx + signature image round-trip

`docx` requires PNG bytes (Buffer) not data URLs. We strip the
`data:image/png;base64,` prefix in `docx_builder.ts` and decode.

## P4. AES-GCM auth tag is mandatory

When the vault file is tampered with, decryption must fail
loudly. Test `vault.test.ts` "modifying ciphertext breaks
decryption" enforces this.

## P5. Express 4 + ESM

We use `"type": "module"` in package.json and let TypeScript
emit ESM. The bin loads compiled `server-dist/app.js` by URL.

## P6. CLI passphrase default cannot rely on env at install

The default passphrase is hostname+username so a fresh install
works without prompting. Users override with `YUEMAIL_VAULT_PASS`
in production environments where determinism matters.

## P7. SMTP "not configured" must be a 4xx with a clear code

Acceptance #4 requires a meaningful error when SMTP creds are
absent. We return HTTP 400 with `{ error: "smtp_not_configured",
message: "Configura SMTP en el vault antes de enviar." }` and
the regression suite asserts both shape and code.
