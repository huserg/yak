# Security policy

## Reporting a vulnerability

Do not report a vulnerability in a public issue. Use GitHub private reporting: the repository's
**Security** tab, then **Report a vulnerability**.

Include the affected version (shown in Settings), the steps to reproduce and the impact you
observed. You get an answer within a few days. The fix ships in a release, and the report is
credited if you wish.

## Supported versions

Only the latest release receives fixes.

## Security model

Data is encrypted in the browser (AES-GCM, key derived from a WebAuthn PRF passkey or a manual
key). The server only stores encrypted blobs and the hash of each environment's authentication
key. A flaw that would let the server, or a third party, read this data in plaintext is critical.
