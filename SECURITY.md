# Security

The People Workshop is a static site: no accounts, no cookies, no server code, no database.

## Reporting a vulnerability

Email **fradekeii@gmail.com** with the subject “Security issue”. Please do not open a public issue for security problems.

## What protects the site

- A strict Content Security Policy: scripts, styles and images load only from this site; no inline scripts, no third-party resources, no frames, no form submissions.
- No referrer is sent to other websites, and external links open without access to this page.
- Download links are only rendered when they use HTTPS.
- Every download can carry a SHA-256 checksum on its card so users can check their file.
