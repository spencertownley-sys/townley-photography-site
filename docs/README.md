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
