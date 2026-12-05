# Hosting notes

## `_headers` and `_redirects` are not used

This site is served by GitHub Pages behind Cloudflare. The two files at the repo root, `_headers` and `_redirects`, use the Netlify and Cloudflare Pages format. GitHub Pages does not read them:

- Jekyll skips files whose names start with an underscore, so neither file is published (both return 404 on the live site).
- None of the headers listed in `_headers` (X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy, long image cache) appear in live responses.
- The wildcard rules in `_redirects` (`/post/*`, `/product-page/*`) do nothing. Those URLs return 404.

The old Wix URLs that do work are handled by the stub folders (`about/`, `book-online/`, `blog/` and so on), each with a canonical link, an instant meta refresh and `noindex, follow`.

The files are kept as a record of the intended rules. Editing them has no effect on the live site.

## Where to set these instead

- Security headers: Cloudflare dashboard, Rules > Transform Rules > Modify Response Header.
- True 301 redirects, including wildcards: Cloudflare dashboard, Rules > Redirect Rules or Bulk Redirects.
- Image cache lifetime: Cloudflare dashboard, Rules > Cache Rules for `/images/*`.
- HTTPS: Cloudflare SSL/TLS > Edge Certificates > Always Use HTTPS, and Enforce HTTPS in the GitHub Pages settings.

## Newsletter signup (MailerLite)

Every signup form (the footer on the main pages, `/newsletter/`, and the optional box on `/book/`) reads one setting: `action` at the top of `js/newsletter.js`. Paste the MailerLite form URL there (Forms > your embedded form > Embed form > HTML code, the value of `action="..."`). Until it is set, the forms show a friendly note with an email link and send nothing.

- The forms post the same fields MailerLite's own embed sends (`fields[email]`, optional `fields[name]`), without loading MailerLite's scripts.
- `/newsletter/?src=instagram` (or any other short tag) records where a signup came from, once `sourceField` is set in `js/newsletter.js` and that text field exists in MailerLite.
- The free guide lives at `/newsletter/guide/` (printable, `noindex`). Link to it from the MailerLite welcome email.
- Tests: `node --test _tests/*.test.mjs` (the `_tests` folder is not published).
