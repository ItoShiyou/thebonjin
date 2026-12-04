/* THE BONJIN — main.js
   content.js の SITE を描画する。2026-11-25 リデザイン（宮崎・セピア・シンプル）。
   JSが失敗しても本文が読めるよう、初期状態はCSSで隠さない（progressive enhancement）。 */
(function () {
  "use strict";
  var S = window.SITE;
  if (!S) return;
  var $ = function (sel) { return document.querySelector(sel); };
  var esc = function (s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  };
  var ext = function (u) { return /^https?:/.test(u); };
  var aTag = function (url, text) {
    return '<a href="' + esc(url) + '"' + (ext(url) ? ' target="_blank" rel="noopener"' : "") + ">" + text + "</a>";
  };
  var paras = function (list) { return list.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join(""); };
  var lines = function (list) { return list.map(esc).join("<br>"); };
  var set = function (sel, html) { var el = $(sel); if (el) el.innerHTML = html; };

  /* ---------- meta ---------- */
  document.title = S.meta.title;
  set("#f-vol", esc(S.meta.vol + " / UPDATED " + S.meta.updated));
  set("#f-colophon", esc(S.footer.colophon));

  /* ---------- hero ---------- */
  if (S.hero) {
    set("#hero-place", esc(S.hero.place));
    set("#hero-copy", S.hero.copy.map(esc).join(""));
  }

  /* ---------- about (宮崎で) ---------- */
  if (S.intro) {
    set("#intro-label", esc(S.intro.label));
    set("#intro-heading", lines(S.intro.heading));
    set("#intro-body", paras(S.intro.body));
  }
  set("#stats", S.stats.map(function (st) {
    return '<div class="stat"><div class="v">' + esc(st.value) +
      (st.unit ? '<span class="u">' + esc(st.unit) + "</span>" : "") +
      '</div><div class="l">' + esc(st.label) + "</div></div>";
  }).join(""));

  /* ---------- services (事業) ---------- */
  var SV = S.services;
  if (SV) {
    set("#svc-list", SV.items.map(function (it) {
      var works = it.works.length ? it.works.map(function (w) {
        var name = w[1] ? aTag(w[1], esc(w[0])) : esc(w[0]);
        return "<li>" + name + (w[2] ? '<span class="w-note">' + esc(w[2]) + "</span>" : "") + "</li>";
      }).join("") : '<li class="w-none">これから。最初の実績は、ここに載ります。</li>';
      var list = function (title, items, cls) {
        return '<div><h4>' + title + '</h4><ul class="' + cls + '">' +
          items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
      };
      var F = it.featured;
      var feat = F ? '<div class="svc-feat">' +
        '<p class="svc-price">' + F.prices.map(function (p) {
          return '<span><small>' + esc(p[0]) + "</small><b>" + esc(p[1]) + "</b>円</span>";
        }).join("") + '<em>' + esc(F.priceNote) + "</em></p>" +
        '<ol class="svc-steps">' + F.steps.map(function (st, i) {
          return '<li><span class="en">0' + (i + 1) + "</span><b>" + esc(st[0]) + "</b><small>" + esc(st[1]) + "</small></li>";
        }).join("") + "</ol>" +
        '<div class="svc-apply">' + F.apply.map(function (b, i) {
          return '<a class="btn' + (i ? " btn-sub" : "") + '" href="' + esc(b[1]) + '">' + esc(b[0]) + "<small>" + esc(b[2]) + "</small></a>";
        }).join("") + "</div></div>" : "";
      return '<article class="svc' + (F ? " is-feat" : "") + '" id="svc-' + esc(it.no) + '">' +
        '<header class="svc-head">' +
        '<span class="svc-no en">' + esc(it.no) + "</span>" +
        '<div><p class="svc-en en">' + esc(it.en) + "</p>" +
        '<h3 class="svc-name">' + esc(it.name) + "</h3></div>" +
        '<span class="chip' + (it.status === "受付中" ? "" : " ghost") + '">' + esc(it.status) + "</span>" +
        "</header>" +
        '<p class="svc-body">' + esc(it.body) + "</p>" +
        feat +
        (it.lp ? '<p class="svc-lp"><a href="' + esc(it.lp) + '">' + esc(it.lpLabel || "専用ページを見る →") + "</a>" +
          (it.student ? '<a href="' + esc(it.student) + '">学生はこちら（学割） →</a>' : "") + "</p>" : "") +
        '<details class="svc-more"><summary>くわしく</summary><div class="svc-cols">' +
        (it.points ? list("できること", it.points, "svc-pt") : "") +
        '<div><h4>実績</h4><ul class="svc-works">' + works + "</ul></div>" +
        "</div></details></article>";
    }).join(""));
    set("#svc-flow", SV.flow.map(function (f, i) {
      return '<li><span class="en">0' + (i + 1) + "</span>" + esc(f) + "</li>";
    }).join(""));
    set("#svc-contact", "<p>" + esc(SV.contact.text) + '</p><div class="contact-links">' +
      SV.contact.links.map(function (l) {
        return '<a class="btn" href="' + esc(l[1]) + '">' + esc(l[0]) + "　" + esc(l[2]) + "</a>";
      }).join("") + "</div>");
  }

  /* ---------- message ---------- */
  if (S.message) {
    set("#msg-label", esc(S.message.label));
    set("#msg-heading", esc(S.message.heading));
    set("#msg-body", paras(S.message.body));
  }

  /* ---------- members ---------- */
  set("#about-body", paras(S.about.body));
  var ledger = $("#ledger");
  if (ledger) {
    var rowHTML = function (m) {
      var detailId = "member-detail-" + esc(m.no);
      var detailStart = '<div class="row-detail" id="' + detailId + '">';
      var avatar = m.initial ? '<a class="member-avatar" href="' + esc(m.page || "#" + detailId) +
        '" aria-label="' + esc(m.name) + 'の詳細">' +
        '<span aria-hidden="true">' + esc(m.initial) + '</span>' +
        (m.avatar ? '<img src="' + esc(m.avatar) + '" width="56" height="56" alt="">' : "") +
        '</a>' : '';
      var detail;
      if (m.bio) {
        detail = detailStart + '<p>' + esc(m.bio) + "</p>" +
          (m.facts.length ? '<ul class="facts">' + m.facts.map(function (f) {
            return '<li><span class="k">' + esc(f[0]) + "</span><span>" + esc(f[1]) + "</span></li>";
          }).join("") + "</ul>" : "") +
          (m.links.length ? '<div class="links">' + m.links.map(function (l) {
            return aTag(l[1], esc(l[0]) + "：" + esc(l[2]));
          }).join("") + "</div>" : "") +
          (m.page ? '<p class="more"><a href="' + esc(m.page) + '">紹介ページ →</a></p>' : "") +
          "</div>";
      } else {
        detail = detailStart + '<p class="soon en">Coming soon</p></div>';
      }
      return '<div class="row"><div class="member-row-header">' + avatar +
        '<button class="row-main" type="button" aria-expanded="false" aria-controls="' + detailId + '">' +
        '<span class="row-name">' + esc(m.name) +
        '<span class="reading">' + esc([m.reading, m.tags.join(" / ")].filter(Boolean).join(" — ")) + "</span></span>" +
        '<span class="row-role">' + esc(m.role) + "</span>" +
        '<span class="plus" aria-hidden="true"></span>' +
        "</button></div>" + detail + "</div>";
    };
    /* 中心メンバーは常に表示、サブメンバー（COMING SOON を含む）は開閉できるまとまりにする */
    var mains = S.members.filter(function (m) { return m.group !== "sub"; });
    var subs = S.members.filter(function (m) { return m.group === "sub"; });
    ledger.innerHTML =
      (subs.length ? '<p class="ledger-group">中心メンバー</p>' : "") +
      mains.map(rowHTML).join("") +
      (subs.length ? '<details class="ledger-sub"><summary><span>サブメンバー</span>' +
        '<span class="ledger-sub-names">' + esc(subs.map(function (m) { return m.name; }).join(" ／ ")) + "</span>" +
        '<span class="plus" aria-hidden="true"></span></summary>' + subs.map(rowHTML).join("") + "</details>" : "");
    ledger.dataset.enhanced = "true";
    var setOpenRow = function (openRow) {
      ledger.querySelectorAll(".row").forEach(function (row) {
        var isOpen = row === openRow;
        row.classList.toggle("open", isOpen);
        row.querySelector(".row-main").setAttribute("aria-expanded", String(isOpen));
      });
    };
    var openLinkedDetail = function (hash) {
      if (!/^#member-detail-\d+$/.test(hash)) return;
      var detail = document.getElementById(hash.slice(1));
      if (!detail || !ledger.contains(detail)) return;
      var group = detail.closest(".ledger-sub");
      if (group) group.open = true;
      setOpenRow(detail.closest(".row"));
      return detail;
    };
    ledger.addEventListener("click", function (e) {
      var avatar = e.target.closest('.member-avatar[href^="#"]');
      if (avatar) {
        openLinkedDetail(avatar.hash);
        return;
      }
      var btn = e.target.closest(".row-main");
      if (!btn) return;
      var row = btn.closest(".row");
      setOpenRow(row.classList.contains("open") ? null : row);
    });
    var followMemberHash = function () {
      var detail = openLinkedDetail(window.location.hash);
      if (detail) detail.scrollIntoView();
    };
    window.addEventListener("hashchange", followMemberHash);
    followMemberHash();
  }

  /* ---------- products ---------- */
  set("#products-list", S.products.map(function (g) {
    var rows = g.items.map(function (p) {
      var title = p.url ? aTag(p.url, esc(p.title)) : esc(p.title);
      var lit = p.status === "公開中" || p.status === "受賞";
      return '<div class="p-row"><span class="chip' + (lit ? "" : " ghost") + '">' + esc(p.status) + "</span>" +
        '<div><p class="p-title">' + title + "</p>" +
        (p.hook ? '<p class="p-hook">' + esc(p.hook) + "</p>" : "") +
        '<p class="p-meta">' + esc(p.meta) + "</p></div></div>";
    }).join("");
    return '<div class="p-group"><h3 class="p-group-head"><span class="en">' + esc(g.en) + "</span>" +
      esc(g.name) + '<span class="p-count">' + g.items.length + "</span></h3>" + rows + "</div>";
  }).join("") + (S.upcoming ? '<div class="p-upcoming"><h3 class="p-up-head">' + esc(S.upcoming.heading) +
    '<span class="p-up-note">' + esc(S.upcoming.note) + "</span></h3><ul>" +
    S.upcoming.items.map(function (u) {
      return "<li><b>" + esc(u.title) + "</b><span>" + esc(u.meta) + "</span></li>";
    }).join("") + "</ul></div>" : ""));

  /* ---------- company ---------- */
  if (S.company) {
    set("#co-label", esc(S.company.label));
    set("#co-heading", esc(S.company.heading));
    set("#co-table", S.company.rows.map(function (r) {
      return "<div><dt>" + esc(r[0]) + "</dt><dd>" + esc(r[1]) + "</dd></div>";
    }).join(""));
  }

  /* ---------- footer ---------- */
  set("#f-credits", S.footer.credits.map(function (c) {
    return "<li>" + esc(c[0]) + "：" + esc(c[1]) + "</li>";
  }).join(""));
  set("#f-links", S.footer.links.map(function (l) {
    return "<li>" + aTag(l[1], esc(l[0])) + "</li>";
  }).join(""));

  /* ---------- header shadow on scroll ---------- */
  var head = $(".site-head");
  if (head) {
    var onScroll = function () { head.classList.toggle("scrolled", window.scrollY > 40); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------- quiet fade-in ---------- */
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "IntersectionObserver" in window) {
    var targets = document.querySelectorAll(".sec-title, .sec-body, .svc, .dark .wrap, #contact .wrap");
    targets.forEach(function (el) { el.classList.add("rv"); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  }
})();
