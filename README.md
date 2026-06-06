# Yuemail

Voice-first, accessible email + signed-document dispatch.
Local-only, single-user, BYOK SMTP/IMAP.

## Install

```
npm i -g @yujinapp/yuemail
```

## First run

```
yuemail vault setup    # 12-field interactive wizard
yuemail                # launches server + opens browser
```

Yuemail binds `127.0.0.1:5180` only. It never opens an external interface.

## Voice commands (Spanish)

| Phrase                                | Action                       |
|---------------------------------------|------------------------------|
| `nuevo documento` / `documento nuevo` | Clear editor                 |
| `abrir documento [nombre]`            | Load most recent or by name  |
| `guardar firma`                       | Open signature pad           |
| `firmar`                              | Insert saved signature       |
| `iniciar dictado`                     | Begin transcription          |
| `fin dictado`                         | Stop transcription           |
| `enviar a <email>`                    | Open send dialog (prefilled) |
| `leer bandeja`                        | List recent inbox envelopes  |
| `detener voz`                         | Mute microphone              |

Spoken `arroba` becomes `@`, spoken `punto` becomes `.`. Voice
recognition uses the browser Web Speech API (Chrome / Edge /
Safari). On unsupported browsers, the four toolbar buttons +
keyboard remain fully usable.

## Toolbar buttons

Four named buttons are always visible:

- `Nuevo documento`
- `Abrir documento`
- `Guardar firma`
- `Firmar`

Every button is keyboard-focusable and screen-reader announced.

## Privacy

- No login, no telemetry, no remote API.
- Documents live as JSON under `~/.yuemail/documents/<id>.json`.
- Signatures live under `~/.yuemail/signatures/default.png`.
- Vault is AES-256-GCM with scrypt-derived key. The default
  passphrase is derived from hostname + username; override with
  `YUEMAIL_VAULT_PASS`.
- The only outbound network calls are the user-configured IMAP
  and SMTP servers.

## CLI

```
yuemail                       Lanza el server y abre el navegador
yuemail start                 Lanza el server (sin browser)
yuemail vault list            Nombres de claves guardadas
yuemail vault set <k> <v>     Guarda un valor en el vault
yuemail vault delete <k>      Borra una clave
yuemail vault setup           Wizard 12 campos
yuemail version
yuemail help
```

## License

MIT.
