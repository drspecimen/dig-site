// Website content from DIG Admin: product pages, news, supporters wall, careers and the newsletter sign-up.
// Every part has a built-in fallback, so the page still works if the admin can't be reached.
(function () {
  var API = "https://admin.drspecimen.online";
  var ARROW = "<svg class=\"icon\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M5 12h14\" /> <path d=\"m12 5 7 7-7 7\" /> </svg>", ICONS = {"book": "<svg class=\"icon\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M12 7v14\" /> <path d=\"M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z\" /> </svg>", "check": "<svg class=\"icon\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"M20 6 9 17l-5-5\" /> </svg>", "mega": "<svg class=\"icon\" aria-hidden=\"true\" xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > <path d=\"m3 11 18-5v12L3 14v-3z\" /> <path d=\"M11.6 16.8a3 3 0 1 1-5.8-1.6\" /> </svg>"};
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function get(path) { return fetch(API + path).then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); }); }
  function q(s, root) { return (root || document).querySelector(s); }
  function all(s, root) { return [].slice.call((root || document).querySelectorAll(s)); }
  function day(s) { var d = new Date(s); return isNaN(d) ? (s || "") : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); }
  var GRAD = ["linear-gradient(135deg,#1E5AA8,#0A1B33)", "linear-gradient(135deg,#0B6B4E,#0A3B33)", "linear-gradient(135deg,#7A4A00,#0A1B33)", "linear-gradient(135deg,#5B3FA8,#0A1B33)"];
  function newsCard(n, i) {
    var a = el("a", "news in"); a.href = "news.html?a=" + encodeURIComponent(n.slug);
    var t = el("div", "thumb"); t.style.background = GRAD[i % GRAD.length];
    if (n.image) { var img = el("img"); img.src = n.image; img.alt = ""; img.loading = "lazy"; t.appendChild(img); } else t.innerHTML = ICONS.book;
    var b = el("div", "b"), m = el("div", "meta"); m.appendChild(el("i", null, n.tag || "News")); m.appendChild(document.createTextNode(day(n.date)));
    b.appendChild(m); b.appendChild(el("h3", null, n.title)); b.appendChild(el("p", null, n.summary || ""));
    var l = el("span", "link", "Read article "); l.insertAdjacentHTML("beforeend", ARROW); b.appendChild(l);
    a.appendChild(t); a.appendChild(b); return a;
  }
  function html(box, safe) { box.innerHTML = safe; }      // HTML made safe by DIG Admin (services/content.py render)
  if (!window.fetch) return;

  // ---- news grids: admin posts first, then the built-in articles ----
  all("[data-news-grid]").forEach(function (box) {
    var max = +box.getAttribute("data-news-grid") || 3;
    get("/api/site/news?limit=" + max).then(function (j) {
      var items = (j && j.items) || []; if (!items.length) return;
      var old = [].slice.call(box.children);
      box.textContent = "";
      items.slice(0, max).forEach(function (n, i) { box.appendChild(newsCard(n, i)); });
      old.slice(0, Math.max(0, max - items.length)).forEach(function (c) { box.appendChild(c); });
    }).catch(function () {});
  });

  // ---- one article: news.html?a=slug ----
  var art = q("[data-a-body]");
  if (art) {
    var slug = new URLSearchParams(location.search).get("a") || "";
    var miss = function () { q("[data-a=title]").textContent = "Article not found"; q("[data-a-missing]").hidden = false; };
    if (!slug) miss(); else get("/api/site/news/" + encodeURIComponent(slug)).then(function (j) {
      var n = j.item; document.title = n.title + " · DIG";
      q("[data-a=title]").textContent = n.title; q("[data-a=tag]").textContent = n.tag || "News";
      q("[data-a=date]").textContent = day(n.date) + (n.product_name ? " · " + n.product_name : "");
      art.textContent = "";
      if (n.image) { var im = el("img", "art-img"); im.src = n.image; im.alt = ""; art.appendChild(im); }
      var d = el("div"); html(d, n.html); art.appendChild(d);
    }).catch(miss);
  }

  // ---- product page: product.html?p=slug ----
  var pp = q("[data-p-about]");
  if (pp) {
    var ps = new URLSearchParams(location.search).get("p") || "";
    var set = function (k, v) { all('[data-p="' + k + '"]').forEach(function (e) { e.textContent = v || ""; }); };
    var gone = function () { set("name", "Product not found"); q("[data-p-missing]").hidden = false; };
    if (!ps) gone(); else get("/api/site/product/" + encodeURIComponent(ps)).then(function (j) {
      var p = j.product; document.title = p.name + " · DIG";
      set("name", p.name); set("sector", p.sector || "Product"); set("tagline", p.tagline); set("price", p.price_note);
      var st = q('[data-p="status"]'); st.textContent = p.live ? (p.status === "pilot" ? "Pilot" : "Live") : p.status_label; st.className = "tag " + (p.live ? "live" : "soon");
      html(q('[data-p="description"]'), p.description_html || ""); pp.hidden = false;
      var cta = p.live && p.url ? p.url : "";
      ["cta", "cta2"].forEach(function (k) { var a = q('[data-p="' + k + '"]'); a.textContent = p.cta_label; if (cta) { a.href = cta; a.rel = "noopener"; } else a.href = "#wait"; });
      q("[data-p-cta]").hidden = false;
      if (p.features && p.features.length) {
        var fb = q("[data-p-feat]");
        p.features.forEach(function (f, i) { var c = el("div", "card in"); var ic = el("div", "ic" + (i % 3 === 1 ? " o" : i % 3 === 2 ? " g" : "")); ic.innerHTML = ICONS.check; c.appendChild(ic); c.appendChild(el("h3", null, f.title)); if (f.text) c.appendChild(el("p", null, f.text)); fb.appendChild(c); });
        q("[data-p-features]").hidden = false;
      }
      if (p.screenshots && p.screenshots.length) {
        var sb = q("[data-p-shot]");
        p.screenshots.forEach(function (u) { var a = el("a"); a.href = u; a.target = "_blank"; a.rel = "noopener"; var im = el("img"); im.src = u; im.alt = p.name + " screen"; im.loading = "lazy"; a.appendChild(im); sb.appendChild(a); });
        q("[data-p-shots]").hidden = false;
      }
      if (!p.live) { var w = q("[data-p-wait]"); w.id = "wait"; w.hidden = false; q("[data-p-wait] form").setAttribute("data-product", p.slug); }
      if (p.news && p.news.length) { var nb = q("[data-p-newsgrid]"); p.news.forEach(function (n, i) { nb.appendChild(newsCard(n, i)); }); q("[data-p-news]").hidden = false; }
      if (p.giving) {
        var gb = q("[data-p-givebox]"), d = el("div"); d.setAttribute("data-dig-give", p.slug); gb.appendChild(d); q("[data-p-give]").hidden = false;
        if (window.DIGGive) window.DIGGive.scan(); else window.addEventListener("load", function () { window.DIGGive && window.DIGGive.scan(); });
      }
    }).catch(gone);
  }

  // ---- supporters wall ----
  var wall = q("[data-sup-wall]");
  if (wall) get("/api/site/supporters").then(function (j) {
    var items = (j && j.items) || []; if (!items.length) return;
    q("[data-sup-title]").textContent = "Thank you to our supporters";
    items.forEach(function (s) {
      var a = el(s.url ? "a" : "div", "sup"); if (s.url) { a.href = s.url; a.rel = "noopener"; a.target = "_blank"; }
      a.title = s.name + (s.tier ? " · " + s.tier : "");
      if (s.logo) { var im = el("img"); im.src = s.logo; im.alt = s.name; im.loading = "lazy"; a.appendChild(im); } else a.appendChild(el("b", null, s.name));
      if (s.tier) a.appendChild(el("small", null, s.tier));
      wall.appendChild(a);
    });
  }).catch(function () {});

  // ---- announcements: top bar, home section, announcements page ----
  function annCard(a) {
    var href = a.has_more ? "announcements.html?a=" + encodeURIComponent(a.slug) : (a.link_url || "announcements.html");
    var c = el("a", "news in"); c.href = href;
    if (/^https:/.test(href) && !a.has_more) { c.target = "_blank"; c.rel = "noopener"; }
    var t = el("div", "thumb"); t.style.background = GRAD[1];
    if (a.image) { var im = el("img"); im.src = a.image; im.alt = ""; im.loading = "lazy"; t.appendChild(im); } else t.innerHTML = ICONS.mega;
    var b = el("div", "b"), m = el("div", "meta"); m.appendChild(el("i", null, a.pinned ? "Pinned" : "Announcement")); m.appendChild(document.createTextNode(day(a.start)));
    b.appendChild(m); b.appendChild(el("h3", null, a.title)); b.appendChild(el("p", null, a.summary || ""));
    var l = el("span", "link", (a.has_more ? "Read more " : (a.link_label || "Learn more") + " ")); l.insertAdjacentHTML("beforeend", ARROW); b.appendChild(l);
    c.appendChild(t); c.appendChild(b); return c;
  }
  var bar = q("[data-ann-bar]"), annHome = q("[data-ann-home]"), annList = q("[data-ann-list]"), annOne = q("[data-ann-one]");
  var closed = {}; try { closed = JSON.parse(localStorage.getItem("dig:ann:closed") || "{}"); } catch (e) {}
  function staticBarExpired() { var u = bar && bar.getAttribute("data-until"); return u && new Date().toISOString().slice(0, 10) > u; }
  if (bar && staticBarExpired()) bar.hidden = true;
  var annSlug = annOne ? new URLSearchParams(location.search).get("a") : null;
  if (bar || annHome || (annList && !annSlug)) get("/api/site/announcements").then(function (j) {
    var items = (j && j.items) || [];
    if (bar) {
      var top = items.filter(function (a) { return (a.placement === "bar" || a.placement === "both") && !closed[a.slug]; })[0];
      if (top) {
        var span = q("[data-ann-text]", bar); span.textContent = top.summary || top.title;
        var href = top.has_more ? "announcements.html?a=" + encodeURIComponent(top.slug) : top.link_url;
        if (href) { span.appendChild(document.createTextNode(" · ")); var a = el("a", null, top.has_more ? "Read more" : (top.link_label || "Learn more")); a.href = href; span.appendChild(a); }
        var x = q("[data-ann-close]", bar); x.hidden = false;
        x.onclick = function () { closed[top.slug] = 1; try { localStorage.setItem("dig:ann:closed", JSON.stringify(closed)); } catch (e) {} bar.hidden = true; };
        bar.hidden = false;
      }
    }
    if (annHome) {
      var home = items.filter(function (a) { return a.placement === "home" || a.placement === "both"; }).slice(0, 3);
      if (home.length) { var g = q("[data-ann-grid]", annHome); home.forEach(function (a) { g.appendChild(annCard(a)); }); annHome.hidden = false; }
    }
    if (annList && !annSlug) {
      if (!items.length) q("[data-ann-empty]").hidden = false;
      items.forEach(function (a) { annList.appendChild(annCard(a)); });
    }
  }).catch(function () { if (annList && !annSlug) q("[data-ann-empty]").hidden = false; });
  if (annOne && annSlug) {
    annList.hidden = true; q("[data-ann-back]").hidden = false;
    get("/api/site/announcements/" + encodeURIComponent(annSlug)).then(function (j) {
      var a = j.item; document.title = a.title + " · DIG";
      q("[data-ann-title]").textContent = a.title; q("[data-ann-lede]").textContent = day(a.start) + (a.expired ? " · This announcement has ended" : "");
      if (a.image) { var im = el("img", "art-img"); im.src = a.image; im.alt = ""; annOne.appendChild(im); }
      if (a.embed) { var w = el("div", "embed"); var f = el("iframe"); f.src = a.embed; f.title = a.title; f.loading = "lazy";
        f.setAttribute("allow", "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"); f.setAttribute("allowfullscreen", ""); w.appendChild(f); annOne.appendChild(w); }
      var d = el("div"); html(d, a.html || ("<p>" + (a.summary || "") + "</p>")); annOne.appendChild(d);
      if (a.link_url) { var btn = el("a", "btn btn-primary", a.link_label || "Learn more"); btn.href = a.link_url; if (/^https:/.test(a.link_url)) { btn.target = "_blank"; btn.rel = "noopener"; } annOne.appendChild(btn); }
      annOne.hidden = false;
    }).catch(function () { q("[data-ann-title]").textContent = "Announcement not found"; q("[data-ann-empty]").hidden = false; });
  }

  // ---- careers ----
  var jobs = q("[data-jobs]");
  if (jobs) get("/api/site/jobs").then(function (j) {
    var items = (j && j.items) || []; if (!items.length) return;
    q("[data-jobs-empty]").hidden = true;
    items.forEach(function (x) {
      var d = el("details", "job card"), s = el("summary");
      var h = el("div"); h.appendChild(el("h3", null, x.title));
      h.appendChild(el("div", "muted", [x.kind, x.location, x.team].filter(Boolean).join(" · ") + (x.closes ? " · Closes " + day(x.closes) : "")));
      s.appendChild(h); s.appendChild(el("span", "link", "Details")); d.appendChild(s);
      if (x.summary) d.appendChild(el("p", null, x.summary));
      var b = el("div", "prose"); html(b, (x.description_html || "") + (x.requirements_html ? "<h3>What you need</h3>" + x.requirements_html : "")); d.appendChild(b);
      var ap = el("a", "btn btn-primary", "Apply"); ap.href = x.apply; if (/^https:/.test(x.apply)) { ap.target = "_blank"; ap.rel = "noopener"; }
      d.appendChild(ap); jobs.appendChild(d);
    });
  }).catch(function () {});

  // ---- newsletter sign-up (footer and waiting lists) ----
  all("form[data-subscribe]").forEach(function (f) {
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = f.querySelector(".f-news-msg") || (f.parentNode && f.parentNode.querySelector(".f-news-msg"));
      var email = f.querySelector("input[type=email]").value.trim(), btn = f.querySelector("button");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "Please enter a valid email address."; return; }
      btn.disabled = true; msg.textContent = "Sending…";
      fetch(API + "/api/site/subscribe", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email, website: (f.querySelector(".hp") || {}).value || "", topics: [f.getAttribute("data-topic") || "all"],
                               product: f.getAttribute("data-product") || "", src: f.getAttribute("data-product") ? "waitlist" : "website" }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { msg.textContent = j.ok ? (j.pending ? "Almost done: check your email and tap the link to confirm." : "You're subscribed. Thank you!") : (j.message || "Please try again."); if (j.ok) f.reset(); })
        .catch(function () { msg.textContent = "We couldn't reach the server. Please try again."; })
        .then(function () { btn.disabled = false; });
    });
  });

  // ---- after confirming or unsubscribing ----
  var sub = new URLSearchParams(location.search).get("subscribed");
  if (sub !== null) {
    var bar = el("div", "notice " + (sub === "1" ? "ok" : "bad"), sub === "1" ? "Thank you. Your subscription to DIG news is confirmed." : (sub === "off" ? "You've been unsubscribed. You won't get more DIG news." : "That link has expired. Please subscribe again from the footer."));
    var x = el("button", null, "×"); x.setAttribute("aria-label", "Close"); x.onclick = function () { bar.remove(); }; bar.appendChild(x);
    document.body.insertBefore(bar, document.body.firstChild);
  }
})();
