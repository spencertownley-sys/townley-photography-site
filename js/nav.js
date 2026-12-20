/* Mobile menu. Below 820px the header shows only the logo and Book, so this adds
   a Menu button that opens the same links in a panel under the header.
   Every page loads this file; the links come from the page's own <nav>. */
(function () {
  "use strict";
  var nav = document.querySelector("nav");
  var links = nav && nav.querySelector(".navlinks");
  if (!links) return;

  var css =
    ".navtoggle{display:none;align-items:center;justify-content:center;width:44px;height:44px;margin-right:-6px;padding:0;border:0;background:none;color:inherit;cursor:pointer;border-radius:10px;}" +
    ".navtoggle:focus-visible{outline:2px solid var(--brass,#A8895C);outline-offset:2px;}" +
    ".navtoggle svg{width:24px;height:24px;}" +
    ".navtoggle .x{display:none;}nav.menuopen .navtoggle .x{display:block;}nav.menuopen .navtoggle .bars{display:none;}" +
    ".navpanel{display:none;}" +
    /* Current page: underline it so it isn't marked by colour alone, and use a
       lighter brass while the header sits over a dark hero photo. */
    ".navlinks a.on:not(.bookbtn){text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:7px;}" +
    "nav:not(.onlight):not(.scrolled):not(.menuopen) .navlinks a.on{color:#E2C99C;}" +
    "@media(max-width:820px){" +
      ".navtoggle{display:inline-flex;}" +
      ".navlinks{gap:14px;}" +
      "nav.menuopen{background:#F6F2EB;border-bottom:1px solid rgba(27,26,31,.08);}" +
      "nav.menuopen .nav-light,nav.menuopen .nav-light .mono,nav.menuopen .navtoggle{color:#1B1A1F;}" +
      "nav.menuopen .navpanel{display:block;}" +
      ".navpanel{position:absolute;top:100%;left:0;right:0;background:#F6F2EB;border-bottom:1px solid rgba(27,26,31,.1);box-shadow:0 18px 30px rgba(27,26,31,.12);padding:6px 0 14px;}" +
      ".navpanel a{display:block;padding:14px 32px;font-family:'Fraunces',serif;font-size:22px;color:#1B1A1F;}" +
      ".navpanel a.on{color:#846B47;}" +
      ".navpanel a:focus-visible{outline:2px solid #A8895C;outline-offset:-4px;}" +
    "}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var panel = document.createElement("div");
  panel.className = "navpanel";
  panel.id = "navpanel";
  Array.prototype.forEach.call(links.querySelectorAll("a:not(.bookbtn)"), function (a) {
    var c = a.cloneNode(true);
    c.removeAttribute("style");
    panel.appendChild(c);
  });
  nav.appendChild(panel);

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "navtoggle";
  btn.setAttribute("aria-controls", "navpanel");
  btn.setAttribute("aria-expanded", "false");
  btn.setAttribute("aria-label", "Open menu");
  btn.innerHTML =
    '<svg class="bars" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>' +
    '<svg class="x" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  links.appendChild(btn);

  function setOpen(open) {
    nav.classList.toggle("menuopen", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  btn.addEventListener("click", function () { setOpen(!nav.classList.contains("menuopen")); });
  panel.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("menuopen")) { setOpen(false); btn.focus(); }
  });
  document.addEventListener("click", function (e) {
    if (nav.classList.contains("menuopen") && !nav.contains(e.target)) setOpen(false);
  });
  matchMedia("(min-width:821px)").addEventListener("change", function (m) { if (m.matches) setOpen(false); });
})();
