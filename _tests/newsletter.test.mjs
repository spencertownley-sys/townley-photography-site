// Unit tests for /js/newsletter.js. Run: node --test _tests/*.test.mjs
// (Folders starting with "_" are not published by GitHub Pages.)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const NL = require("../js/newsletter.js");
const ML = "https://assets.mailerlite.com/jsonp/1234567/forms/123456789012345678/subscribe";

test("ships unconfigured, so the live site falls back to email until Spencer pastes the URL", () => {
  const cfg = NL.config();
  assert.equal(cfg.action, "");
  assert.equal(NL.isConfigured(cfg.action), false);
  assert.equal(cfg.doubleOptIn, true);
  assert.match(cfg.fallbackEmail, /@townleyphotography\.com$/);
});

test("isConfigured accepts MailerLite form URLs only", () => {
  assert.equal(NL.isConfigured(ML), true);
  assert.equal(NL.isConfigured("  " + ML + "  "), true);
  for (const bad of ["", "PASTE_URL_HERE", "http://assets.mailerlite.com/jsonp/1/forms/2/subscribe",
    "https://evil.example.com/mailerlite.com/x", "https://mailerlite.com.evil.example/x", "javascript:alert(1)", null, undefined]) {
    assert.equal(NL.isConfigured(bad), false, String(bad));
  }
});

test("isValidEmail", () => {
  for (const ok of ["a@b.co", "spencer.townley+news@example.com", " name@example.org "]) assert.equal(NL.isValidEmail(ok), true, ok);
  for (const bad of ["", "plain", "a@b", "a@b.c", "a b@c.com", "<x>@y.com", "a@@b.com", "a".repeat(250) + "@b.com"]) assert.equal(NL.isValidEmail(bad), false, bad);
});

test("cleanSource keeps tags short and safe", () => {
  assert.equal(NL.cleanSource("Instagram"), "instagram");
  assert.equal(NL.cleanSource("journal-real-estate"), "journal-real-estate");
  assert.equal(NL.cleanSource("<script>alert(1)</script>"), "script-alert-1-script");
  assert.equal(NL.cleanSource("x".repeat(80)).length, 40);
  assert.equal(NL.cleanSource(null), "");
});

test("firstName takes the first word only", () => {
  assert.equal(NL.firstName("  Lauren  Smith "), "Lauren");
  assert.equal(NL.firstName(""), "");
});

test("buildBody matches MailerLite's embed fields and omits the honeypot", () => {
  const body = new URLSearchParams(NL.buildBody({ email: " a@b.co ", name: "Kendra Jones", source: "Footer" }, { sourceField: "" }));
  assert.equal(body.get("fields[email]"), "a@b.co");
  assert.equal(body.get("fields[name]"), "Kendra");
  assert.equal(body.get("ml-submit"), "1");
  assert.equal(body.get("anticsrf"), "true");
  assert.equal(body.get("ajax"), "1");
  assert.equal(body.has("nl_hp"), false);
  assert.equal([...body.keys()].some(k => k.includes("source")), false, "no source field unless configured");

  const withSrc = new URLSearchParams(NL.buildBody({ email: "a@b.co", source: "instagram" }, { sourceField: "signup_source" }));
  assert.equal(withSrc.get("fields[signup_source]"), "instagram");
  assert.equal(withSrc.has("fields[name]"), false);

  const hostileField = new URLSearchParams(NL.buildBody({ email: "a@b.co", source: "x" }, { sourceField: "a]&b[" }));
  assert.equal(hostileField.get("fields[ab]"), "x");
});

test("parseResponse", () => {
  assert.deepEqual(NL.parseResponse(200, '{"success":true}'), { ok: true });
  assert.deepEqual(NL.parseResponse(200, 'mlWebformSubmitted({"success":true});'), { ok: true });
  const err = NL.parseResponse(422, '{"success":false,"errors":{"fields":{"email":["The email must be a valid email address."]}}}');
  assert.equal(err.ok, false);
  assert.equal(err.message, "The email must be a valid email address.");
  assert.equal(NL.parseResponse(200, '{"success":false}').ok, false);
  assert.equal(NL.parseResponse(200, "<html>not json</html>").ok, false);
  assert.equal(NL.parseResponse(500, "").ok, false);
  assert.equal(NL.parseResponse(429, '{"message":"Too many attempts"}').message, "Too many attempts");
});

test("mailtoHref builds a prefilled fallback", () => {
  const href = NL.mailtoHref("contact@townleyphotography.com", "a@b.co");
  assert.ok(href.startsWith("mailto:contact@townleyphotography.com?subject=Newsletter%20signup&body="));
  assert.ok(decodeURIComponent(href.split("body=")[1]).endsWith(": a@b.co"));
});

test("subscribe never posts when unconfigured or email invalid", async () => {
  let called = 0;
  globalThis.fetch = async () => { called++; return new Response('{"success":true}'); };
  assert.deepEqual(await NL.subscribe({ email: "a@b.co" }, { action: "" }), { ok: false, notConfigured: true });
  assert.equal((await NL.subscribe({ email: "nope" }, { action: ML })).ok, false);
  assert.equal(called, 0);
});

test("subscribe posts urlencoded to the configured URL", async () => {
  let seen;
  globalThis.fetch = async (url, opts) => { seen = { url, opts }; return new Response('{"success":true}', { status: 200 }); };
  const res = await NL.subscribe({ email: "a@b.co", name: "Nadir", source: "booking-form" }, { action: ML, sourceField: "signup_source" });
  assert.deepEqual(res, { ok: true });
  assert.equal(seen.url, ML);
  assert.equal(seen.opts.method, "POST");
  assert.equal(seen.opts.headers["Content-Type"], "application/x-www-form-urlencoded");
  const b = new URLSearchParams(seen.opts.body);
  assert.equal(b.get("fields[signup_source]"), "booking-form");
});

test("subscribe reports network failure instead of throwing", async () => {
  globalThis.fetch = async () => { throw new TypeError("network"); };
  assert.equal((await NL.subscribe({ email: "a@b.co" }, { action: ML })).ok, false);
});

test("action URL appears in exactly one place in the site", () => {
  const src = readFileSync(new URL("../js/newsletter.js", import.meta.url), "utf8");
  assert.equal((src.match(/^\s*action:\s*"/gm) || []).length, 1);
});
