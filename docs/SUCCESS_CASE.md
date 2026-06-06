# SUCCESS_CASE -- Yuemail

## One-line product manifest

Yuemail lets a person with motor or visual impairment dictate a
document, sign it, and send it by email from their own machine,
with one final visible "Enviar" confirmation as the only
mandatory hand-interaction.

## North-star journey

Pablo dicta un informe, dice `firmar`, dice
`enviar a ana arroba ejemplo punto com`, y termina. End-to-end
target: under 4 minutes from binary launch to recipient inbox.

## What "success" looks like

- The 4 toolbar buttons are visible at all times.
- The 9 voice phrases are recognised, accent-insensitive,
  filler-tolerant.
- The .docx attachment opens cleanly in Word and LibreOffice.
- Signature insertion has no UI handoff: voice `firmar`, image
  appears in the document, voice confirmation announces success.
- Vault on disk is encrypted -- no plaintext SMTP password,
  ever.

## Anti-goals (v0.x)

- No reply / forward / body fetch.
- No multi-account, no OAuth, no mobile.
- No multi-document tabs.
