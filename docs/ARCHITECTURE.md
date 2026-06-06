# ARCHITECTURE -- Yuemail

## High-level diagram

```
+-----------------+      +-------------------+      +----------+
| Browser (UI)    |<---->| Express server    |<---->| SMTP/IMAP|
| Web Speech API  | HTTP | 127.0.0.1:5180    | TLS  | (BYOK)   |
| React + DS      |      | vault + docs +    |      +----------+
|                 |      | docx + signature  |
+-----------------+      +-------------------+
                                 |
                                 v
                          ~/.yuemail/
                            documents/<id>.json
                            signatures/default.png
                            vault.json (AES-256-GCM)
                            vault.salt (32 bytes random)
```

## Process model

- Single Node process serves the API + static frontend on
  loopback only (`127.0.0.1`).
- No background workers, no DB, no auth.
- All state is filesystem JSON under `~/.yuemail/`.

## Modules

- `server/vault.ts`  -- scrypt + AES-256-GCM at-rest encryption.
- `server/documents.ts` -- per-document JSON persistence.
- `server/signature.ts` -- default.png read/write.
- `server/docx_builder.ts` -- assemble docx from document JSON.
- `server/mailer.ts` -- nodemailer transport + send.
- `server/inbox.ts` -- imapflow envelope list (UID/from/subj/date).
- `server/voice_parser.ts` -- Spanish intent parser (server copy).
- `server/app.ts` -- Express wiring.

- `src/App.tsx` -- React orchestration.
- `src/voice/parser.ts` -- intent parser (frontend copy).
- `src/voice/recognition.ts` -- Web Speech API wrapper.
- `src/components/*` -- toolbar, editor, modals.

## API surface

| Method | Path                            | Purpose                          |
|--------|---------------------------------|----------------------------------|
| GET    | /api/health                     | service ping                     |
| GET    | /api/vault/status               | category booleans + key names    |
| POST   | /api/vault/set                  | add/replace one vault entry      |
| POST   | /api/vault/delete               | remove one vault entry           |
| GET    | /api/documents                  | list (id/title/updated_at)       |
| POST   | /api/documents                  | save (create or replace)         |
| GET    | /api/documents/:id              | load full document               |
| DELETE | /api/documents/:id              | delete document                  |
| POST   | /api/documents/:id/docx         | build and stream .docx           |
| GET    | /api/signature                  | has-default boolean              |
| POST   | /api/signature                  | upload signature PNG (base64)    |
| GET    | /api/signature/image            | retrieve signature base64        |
| POST   | /api/email/send                 | send mail w/ optional .docx      |
| GET    | /api/inbox                      | last 20 envelopes                |
| POST   | /api/voice/parse                | Spanish utterance -> intent JSON |

## Security model

- Server binds loopback only; never LAN.
- Vault uses AES-256-GCM with scrypt-derived key (N=16384,
  r=8, p=1).
- Salt persisted to `vault.salt` (mode 0600).
- Vault file persisted (mode 0600).
- API never returns vault values, only key names + category
  booleans.
