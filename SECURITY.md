# Security

The People Workshop is a static site without accounts or cookies. A small separate server (`counter-server/`) keeps one visit total per page and per day, and the messages sent through the contact form.

## Reporting a vulnerability

Use the [contact form](https://fradeke2.github.io/the-people-workshop/#contact-form) and choose “Security”. Please do not open a public issue for security problems.

## What protects the site

- A Content Security Policy limits scripts, styles and images to this site and blocks inline scripts, frames and form submissions. Pages can only contact the visit counter and GitHub's public API.
- Other websites receive no referrer, and external links open without access to the page.
- Only HTTPS download links are shown.
- A locomotive's page can show the SHA-256 checksum of its file, so users can check their download.
