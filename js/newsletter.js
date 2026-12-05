/* Townley Photography newsletter signup (MailerLite, no MailerLite scripts).
 *
 * ============================ SETUP: EDIT HERE ONLY ============================
 * 1. In MailerLite: Forms > your embedded form > Overview > Embed form > HTML code.
 * 2. Copy the URL inside action="..." It looks like:
 *      https://assets.mailerlite.com/jsonp/1234567/forms/123456789012345678/subscribe
 * 3. Paste it between the quotes of `action` below and save. That is the only
 *    place the URL lives; every signup form on the site reads it from here.
 * Until `action` is filled in, forms do not post anywhere: they show a friendly
 * note with an email link instead, so nobody's signup silently disappears.
 * Full account setup (DNS, double opt-in, automations): MAILERLITE-SETUP.md in the Dec 2026 handoff.
 * ============================================================================== */
var TOWNLEY_NEWSLETTER_CONFIG = {
  action: "",
  /* Keep true when the MailerLite form has double opt-in on (recommended). */
  doubleOptIn: true,
  /* Optional: key of a MailerLite text field that stores where people signed up
     (e.g. "signup_source"). Leave "" until the field exists in MailerLite. */
  sourceField: "",
  /* Where the fallback "email me instead" links point. */
  fallbackEmail: "contact@townleyphotography.com"
};
/* ============================ END OF SETUP ==================================== */

(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) { module.exports = api; }
  else { root.TownleyNewsletter = api; api.init(root.document, TOWNLEY_NEWSLETTER_CONFIG); }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var ACTION_RE = /^https:\/\/([a-z0-9-]+\.)*mailerlite\.com\/\S+$/i;
  var EMAIL_RE = /^[^\s@<>(),;:"\[\]]+@[^\s@<>(),;:"\[\]]+\.[a-z]{2,}$/i;
  var TIMEOUT_MS = 15000;

  function isConfigured(action) {
    return typeof action === "string" && ACTION_RE.test(action.trim());
  }

  function isValidEmail(value) {
    var v = String(value || "").trim();
    return v.length <= 254 && EMAIL_RE.test(v);
  }

  /* Letters, digits and dashes only, so a link like /newsletter/?src=instagram
     can tag the signup without letting arbitrary text into the list. */
  function cleanSource(value) {
    var v = String(value || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
    return v.slice(0, 40);
  }

  function firstName(value) {
    var v = String(value || "").trim().split(/\s+/)[0] || "";
    return v.slice(0, 60);
  }

  /* Builds the same urlencoded body MailerLite's own embed sends. */
  function buildBody(data, cfg) {
    var p = new URLSearchParams();
    p.append("fields[email]", String(data.email || "").trim());
    var name = firstName(data.name);
    if (name) p.append("fields[name]", name);
    var field = cfg && cfg.sourceField ? String(cfg.sourceField).replace(/[^a-z0-9_]/gi, "") : "";
    var src = cleanSource(data.source);
    if (field && src) p.append("fields[" + field + "]", src);
    p.append("ml-submit", "1");
    p.append("anticsrf", "true");
    p.append("ajax", "1");
    return p.toString();
  }

  /* MailerLite answers {"success":true} or {"success":false,"errors":{...}}.
     A JSONP wrapper is tolerated. Anything else counts as a failure. */
  function parseResponse(status, text) {
    var body = String(text || "").trim();
    var m = body.match(/^[\w$.]+\(([\s\S]*)\)\s*;?$/);
    if (m) body = m[1];
    var json = null;
    try { json = JSON.parse(body); } catch (e) { json = null; }
    if (status >= 200 && status < 300 && json && json.success === true) return { ok: true };
    var msg = "";
    if (json && json.errors && json.errors.fields) {
      var f = json.errors.fields;
      var k = Object.keys(f)[0];
      if (k) msg = [].concat(f[k]).join(" ");
    } else if (json && typeof json.message === "string") {
      msg = json.message;
    }
    return { ok: false, message: msg.slice(0, 200) };
  }

  function mailtoHref(fallbackEmail, email) {
    var body = "Please add me to the Townley Photography newsletter" + (email ? ": " + email : ".");
    return "mailto:" + fallbackEmail + "?subject=" + encodeURIComponent("Newsletter signup") +
      "&body=" + encodeURIComponent(body);
  }

  function successText(cfg) {
    return cfg.doubleOptIn
      ? "Almost done. Check your inbox for a confirmation email from Townley Photography and click the link inside to finish. Your free planning guide arrives right after."
      : "You are on the list. Your free planning guide is on its way to your inbox.";
  }

  function setStatus(form, kind, text, mailto) {
    var box = form.querySelector(".nl-status");
    if (!box) return;
    form.setAttribute("data-state", kind);
    box.className = "nl-status nl-status--" + kind;
    box.textContent = text;
    if (mailto) {
      box.appendChild(form.ownerDocument.createTextNode(" "));
      var a = form.ownerDocument.createElement("a");
      a.href = mailto.href;
      a.textContent = mailto.label;
      box.appendChild(a);
      box.appendChild(form.ownerDocument.createTextNode("."));
    }
  }

  function sourceFor(form, doc) {
    var src = form.getAttribute("data-source") || "";
    try {
      var q = new URLSearchParams(doc.location.search).get("src");
      if (q && form.hasAttribute("data-source-from-url")) src = q;
    } catch (e) { /* ignore */ }
    return cleanSource(src);
  }

  function post(action, body) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, TIMEOUT_MS) : null;
    return fetch(action, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "Accept": "application/json" },
      body: body,
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      return r.text().then(function (t) { return parseResponse(r.status, t); });
    }).finally(function () { if (timer) clearTimeout(timer); });
  }

  /* Programmatic signup (used by the booking form's opt-in box).
     Resolves to {ok:true}, {ok:false, message}, or {ok:false, notConfigured:true}. */
  function subscribe(data, cfg) {
    cfg = cfg || {};
    if (!isConfigured(cfg.action)) return Promise.resolve({ ok: false, notConfigured: true });
    if (!isValidEmail(data.email)) return Promise.resolve({ ok: false, message: "invalid email" });
    return post(cfg.action.trim(), buildBody(data, cfg)).catch(function () { return { ok: false, message: "" }; });
  }

  function handleSubmit(e, form, doc, cfg) {
    e.preventDefault();
    var emailEl = form.querySelector('input[name="fields[email]"]');
    var nameEl = form.querySelector('input[name="fields[name]"]');
    var trap = form.querySelector(".nl-hp input");
    var btn = form.querySelector('button[type="submit"]');
    var email = emailEl ? emailEl.value.trim() : "";
    var fallback = cfg.fallbackEmail || "contact@townleyphotography.com";
    if (form.getAttribute("data-busy") === "1") return;

    if (trap && trap.value) { setStatus(form, "ok", successText(cfg)); return; }

    if (!isValidEmail(email)) {
      if (emailEl) { emailEl.setAttribute("aria-invalid", "true"); emailEl.focus(); }
      setStatus(form, "error", "Please enter a valid email address, like name@example.com.");
      return;
    }
    if (emailEl) emailEl.removeAttribute("aria-invalid");

    if (!isConfigured(cfg.action)) {
      setStatus(form, "info", "Thanks! Online signup is not open yet, so email me and I will add you by hand:",
        { href: mailtoHref(fallback, email), label: fallback });
      return;
    }

    form.setAttribute("data-busy", "1");
    if (btn) { btn.disabled = true; btn.setAttribute("data-label", btn.textContent); btn.textContent = "Subscribing..."; }
    setStatus(form, "busy", "Sending...");

    post(cfg.action.trim(), buildBody({ email: email, name: nameEl ? nameEl.value : "", source: sourceFor(form, doc) }, cfg))
      .then(function (res) {
        if (res.ok) {
          setStatus(form, "ok", successText(cfg));
          form.reset();
        } else {
          setStatus(form, "error", "That did not go through" + (res.message ? ": " + res.message.replace(/[.\s]+$/, "") : "") +
            ". Please try again, or email me and I will add you:", { href: mailtoHref(fallback, email), label: fallback });
        }
      })
      .catch(function () {
        setStatus(form, "error", "The signup service could not be reached. Please try again, or email me and I will add you:",
          { href: mailtoHref(fallback, email), label: fallback });
      })
      .finally(function () {
        form.removeAttribute("data-busy");
        if (btn) { btn.disabled = false; btn.textContent = btn.getAttribute("data-label") || "Subscribe"; }
      });
  }

  function init(doc, cfg) {
    if (!doc || !doc.querySelectorAll) return;
    var forms = doc.querySelectorAll("form[data-newsletter]");
    for (var i = 0; i < forms.length; i++) {
      (function (form) {
        if (isConfigured(cfg.action)) { form.setAttribute("action", cfg.action.trim()); form.setAttribute("method", "post"); }
        form.setAttribute("novalidate", "");
        if (!cfg.doubleOptIn) {
          var doi = form.querySelectorAll(".nl-doi");
          for (var j = 0; j < doi.length; j++) doi[j].parentNode.removeChild(doi[j]);
        }
        form.addEventListener("submit", function (e) { handleSubmit(e, form, doc, cfg); });
      })(forms[i]);
    }
    if (cfg.action && !isConfigured(cfg.action) && typeof console !== "undefined") {
      console.warn("Newsletter: the action URL in /js/newsletter.js does not look like a MailerLite form URL, so signups fall back to email.");
    }
  }

  return {
    isConfigured: isConfigured, isValidEmail: isValidEmail, cleanSource: cleanSource, firstName: firstName,
    buildBody: buildBody, parseResponse: parseResponse, mailtoHref: mailtoHref, subscribe: subscribe,
    init: init, config: function () { return typeof TOWNLEY_NEWSLETTER_CONFIG !== "undefined" ? TOWNLEY_NEWSLETTER_CONFIG : {}; }
  };
});
