# Hosting notes

## `_headers` is not used

This site is served by GitHub Pages behind Cloudflare. `_headers` at the repo root uses the Netlify and Cloudflare Pages format, which GitHub Pages does not read: Jekyll skips files whose names start with an underscore, so it is not published, and none of its headers appear in live responses. It is kept as a record of the intended rules.

## Old Wix URLs

The old Wix addresses (`/about-us`, `/book-online`, `/blog`, `/post/...` and so on) were retired in December 2026: they now get the site's 404 page, which links back to every section. `/about/` is a real page again. To send old Wix traffic somewhere specific, add a 301 in Cloudflare (Rules > Redirect Rules or Bulk Redirects).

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
