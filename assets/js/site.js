(function () {
  "use strict";
  document.documentElement.classList.add("js");

  /* Mobil menü */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? toggle.dataset.close : toggle.dataset.open;
    };
    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
  }

  /* Kampanya filmi: yalnız kullanıcı isteğiyle oynatılır */
  document.querySelectorAll("[data-play-video]").forEach(function (btn) {
    var video = document.getElementById(btn.getAttribute("data-play-video"));
    if (!video) return;
    btn.addEventListener("click", function () {
      video.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
      var p = video.play();
      if (p && p.catch) p.catch(function () { video.focus(); });
    });
  });

  /* Kişisel arşiv videoları: kapak görseli yerinde kalır; video yalnız "Videoyu İzle" ile yüklenir (preload yok) */
  document.querySelectorAll("[data-archive-video]").forEach(function (box) {
    var btn = box.querySelector(".play-btn");
    var img = box.querySelector("img");
    if (!btn || !img) return;
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var v = document.createElement("video");
      v.controls = true; v.muted = true; v.playsInline = true; v.preload = "none";
      v.setAttribute("playsinline", "");
      v.poster = img.currentSrc || img.src;
      v.width = 540; v.height = 960;
      v.setAttribute("aria-label", btn.getAttribute("data-label") || img.alt);
      var src = document.createElement("source");
      src.src = box.getAttribute("data-archive-video"); src.type = "video/mp4";
      v.appendChild(src);
      box.classList.add("is-playing");
      box.appendChild(v);
      btn.remove();
      var p = v.play();
      if (p && p.catch) p.catch(function () { v.focus(); });
      else v.focus();
    });
  });
  /* Aynı anda tek video oynar */
  document.addEventListener("play", function (e) {
    document.querySelectorAll("video").forEach(function (o) { if (o !== e.target && !o.paused) o.pause(); });
  }, true);

  /* QR ürün seçici */
  var chooser = document.getElementById("product-chooser");
  if (chooser) {
    var PRODUCTS = {
      "yanimda-kedi":   { family: "YANIMDA",  species: "Kedi",  type: "Yaş Mama",  flavor: "Somonlu", weight: "100 g" },
      "yanimda-kopek":  { family: "YANIMDA",  species: "Köpek", type: "Yaş Mama",  flavor: "Tavuklu", weight: "150 g" },
      "paylas-kedi":    { family: "PAYLAŞ",   species: "Kedi",  type: "Kuru Mama", flavor: "Tavuklu", weight: "500 g" },
      "paylas-kopek":   { family: "PAYLAŞ",   species: "Köpek", type: "Kuru Mama", flavor: "Tavuklu", weight: "500 g" },
      "birlikte-kedi":  { family: "BİRLİKTE", species: "Kedi",  type: "Kuru Mama", flavor: "Somonlu", weight: "2 kg" },
      "birlikte-kopek": { family: "BİRLİKTE", species: "Köpek", type: "Kuru Mama", flavor: "Somonlu", weight: "3 kg" }
    };
    var cta = document.getElementById("chooser-cta");
    var summary = document.getElementById("chooser-summary");
    var hint = summary.textContent;

    var update = function () {
      var f = chooser.querySelector('input[name="aile"]:checked');
      var s = chooser.querySelector('input[name="tur"]:checked');
      var key = f && s ? f.value + "-" + s.value : null;
      var p = key && PRODUCTS[key];
      if (p) {
        summary.innerHTML = "";
        var strong = document.createElement("strong");
        strong.textContent = p.family + " · " + p.species;
        summary.appendChild(strong);
        summary.appendChild(document.createTextNode(" — " + p.type + ", " + p.flavor + ", " + p.weight));
        cta.setAttribute("href", "../urunler/" + key + "/" + (document.documentElement.getAttribute("data-index-links") ? "index.html" : ""));
        cta.removeAttribute("aria-disabled");
      } else {
        summary.textContent = hint;
        cta.removeAttribute("href");
        cta.setAttribute("aria-disabled", "true");
      }
      try {
        sessionStorage.setItem("umut-qr", JSON.stringify({ aile: f ? f.value : null, tur: s ? s.value : null }));
      } catch (e) { /* depolama kapalı olabilir */ }
    };

    // Geri dönüldüğünde seçimi koru (kişisel veri içermez)
    try {
      var saved = JSON.parse(sessionStorage.getItem("umut-qr") || "null");
      if (saved) {
        ["aile", "tur"].forEach(function (n) {
          if (!saved[n]) return;
          var el = chooser.querySelector('input[name="' + n + '"][value="' + saved[n] + '"]');
          if (el) el.checked = true;
        });
      }
    } catch (e) { /* yok say */ }

    chooser.addEventListener("change", update);
    cta.addEventListener("click", function (e) {
      if (cta.getAttribute("aria-disabled") === "true") e.preventDefault();
    });
    update();
  }

  /* Ürün listesi filtresi: Tümü / Kedi / Köpek (seçim URL'de ve oturumda korunur) */
  var katalog = document.getElementById("katalog");
  if (katalog) {
    var status = document.getElementById("filtre-durum");
    var labels = { tumu: "3 ürün ailesi · 6 ürün", kedi: "Kedi için 3 ürün", kopek: "Köpek için 3 ürün" };
    var apply = function (val, push) {
      if (!labels[val]) val = "tumu";
      katalog.setAttribute("data-filter", val);
      var r = document.getElementById("f-" + val);
      if (r) r.checked = true;
      if (status) status.textContent = labels[val];
      try { sessionStorage.setItem("umut-tur", val); } catch (e) { /* yok say */ }
      if (push && window.history && history.replaceState) {
        try {
          var u = new URL(window.location.href);
          if (val === "tumu") u.searchParams.delete("tur"); else u.searchParams.set("tur", val);
          history.replaceState(null, "", u.pathname + u.search + u.hash);
        } catch (e) { /* bazı ortamlarda adres değiştirilemez */ }
      }
    };
    var initial = null;
    try { initial = new URL(window.location.href).searchParams.get("tur"); } catch (e) { /* yok say */ }
    if (!initial) { try { initial = sessionStorage.getItem("umut-tur"); } catch (e) { /* yok say */ } }
    apply(initial || "tumu", false);
    document.getElementById("tur-filtre").addEventListener("change", function (e) {
      if (e.target.name === "tur") apply(e.target.value, true);
    });
  }
  var indexLinks = !!document.documentElement.getAttribute("data-index-links");
  var store = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* depolama kapalı olabilir */ } }
  };

  /* Bağış yolculuğu: tercih yalnız bu sekmenin oturumunda tutulur; kişisel veri yok, URL'ye yazılmaz */
  var DESTEK = {
    beslenme: { ad: "Beslenme Desteği", ikon: "icon-mama.svg" },
    tedavi:   { ad: "Tedavi ve Bakım",  ikon: "icon-tedavi.svg" },
    acil:     { ad: "Acil Destek",      ikon: "icon-barinak.svg" },
    genel:    { ad: "Genel Destek",     ikon: "icon-bagis.svg" }
  };
  /* Dış bağış bağlantısı (Animals Australia, proje sahibince onaylı) HTML'de düz bağlantıdır:
     JS gerektirmeden yeni sekmede açılır. UMUT ödeme almaz; dönüş ödeme onayı değildir. */

  var form = document.getElementById("destek-form");
  if (form) {
    var next = document.getElementById("destek-devam");
    var hintEl = document.getElementById("destek-ipucu");
    next.disabled = false; // JS yokken düğme kapalı kalır
    var chosen = function () { return form.querySelector('input[name="destek"]:checked'); };
    var sync = function () {
      var c = chosen();
      if (c) { next.removeAttribute("aria-disabled"); hintEl.classList.remove("is-alert"); store.set("umut-destek", c.value); }
      else next.setAttribute("aria-disabled", "true");
      hintEl.hidden = !!c;
    };
    var saved = store.get("umut-destek");
    if (saved && DESTEK[saved]) { var r = document.getElementById("d-" + saved); if (r) r.checked = true; }
    form.addEventListener("change", sync);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var c = chosen();
      if (!c) {
        hintEl.hidden = false;
        hintEl.classList.add("is-alert");
        form.querySelector('input[name="destek"]').focus();
        return;
      }
      store.set("umut-destek", c.value);
      window.location.href = form.getAttribute("action") + (indexLinks ? "index.html" : "");
    });
    sync();
  }

  var ozet = document.getElementById("tercih-ozet");
  if (ozet) {
    var key = store.get("umut-destek");
    var d = key && DESTEK[key];
    if (d) {
      document.getElementById("tercih-ad").textContent = d.ad;
      var ik = document.getElementById("tercih-ikon");
      ik.setAttribute("src", ik.getAttribute("src").replace(/icon-[a-z-]+\.svg$/, d.ikon));
      ozet.setAttribute("data-state", "chosen");
    }
  }

  /* Etki Raporları: tek ortak arşiv, destek türü filtresi (?alan=) */
  var arsiv = document.getElementById("arsiv");
  if (arsiv) {
    var empty = document.getElementById("bos-durum");
    var cards = arsiv.querySelectorAll(".report-card");
    var ALANLAR = ["tumu", "beslenme", "tedavi", "acil"];
    var applyAlan = function (val, push) {
      if (ALANLAR.indexOf(val) < 0) val = "tumu";
      arsiv.setAttribute("data-filter", val);
      var rb = document.getElementById("a-" + val);
      if (rb) rb.checked = true;
      var shown = 0;
      cards.forEach(function (c) {
        var ok = val === "tumu" || (" " + c.getAttribute("data-alan") + " ").indexOf(" " + val + " ") > -1;
        c.hidden = !ok; if (ok) shown++;
      });
      empty.hidden = shown > 0;
      if (push && window.history && history.replaceState) {
        try {
          var u = new URL(window.location.href);
          if (val === "tumu") u.searchParams.delete("alan"); else u.searchParams.set("alan", val);
          history.replaceState(null, "", u.pathname + u.search + u.hash);
        } catch (e) { /* yok say */ }
      }
    };
    var ilk = null;
    try { ilk = new URL(window.location.href).searchParams.get("alan"); } catch (e) { /* yok say */ }
    applyAlan(ilk || "tumu", false);
    document.getElementById("alan-filtre").addEventListener("change", function (e) {
      if (e.target.name === "alan") applyAlan(e.target.value, true);
    });
  }
  /* Formlar: alan doğrulaması ve durumlar. Veri gönderilmez, saklanmaz; fotoğraf yalnız yerel önizlemedir. */
  var MSG = {
    required: "Lütfen bu alanı doldur.",
    email: "Lütfen geçerli bir e-posta adresi gir.",
    ready: "Bilgilerin hazır. Gönderim henüz etkin değil."
  };
  document.querySelectorAll("form[data-umut-form]").forEach(function (f) {
    var submit = f.querySelector('[type="submit"]');
    var status = f.querySelector(".form-status");
    if (submit) submit.disabled = false; // JS yokken gönderim düğmesi kapalı kalır
    var errId = 0;
    var check = function (el) {
      var box = el.closest(".field");
      var msg = "";
      var v = (el.value || "").trim();
      if (el.required && !v) msg = MSG.required;
      else if (el.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = MSG.email;
      else if (el.type === "number" && v && !(Number(v) > 0)) msg = MSG.required;
      var err = box && box.querySelector(".field-error[data-for='" + el.id + "']");
      if (msg) {
        if (!err && box) {
          err = document.createElement("p");
          err.className = "field-error";
          err.id = "hata-" + (++errId) + "-" + el.id;
          err.setAttribute("data-for", el.id);
          box.appendChild(err);
        }
        if (err) { err.textContent = msg; el.setAttribute("aria-describedby", err.id); }
        el.setAttribute("aria-invalid", "true");
        if (box) box.classList.add("has-error");
      } else {
        if (err) err.remove();
        el.removeAttribute("aria-invalid");
        el.removeAttribute("aria-describedby");
        if (box && !box.querySelector(".field-error")) box.classList.remove("has-error");
      }
      return !msg;
    };
    var fields = function () { return f.querySelectorAll("input:not([type=file]), select, textarea"); };
    fields().forEach(function (el) {
      el.addEventListener("blur", function () { if (el.value || el.getAttribute("aria-invalid")) check(el); });
      el.addEventListener("input", function () {
        if (el.getAttribute("aria-invalid")) check(el);
        if (status) { status.textContent = ""; status.className = "form-status"; }
      });
    });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var first = null;
      fields().forEach(function (el) { if (!check(el) && !first) first = el; });
      if (first) {
        status.textContent = "";
        status.className = "form-status";
        first.focus();
        return;
      }
      status.textContent = MSG.ready;
      status.className = "form-status is-ready";
    });

    /* İsteğe bağlı fotoğraf: yalnız yerel önizleme ve temizleme */
    var ph = f.querySelector("[data-photo]");
    if (ph) {
      var input = ph.querySelector('input[type="file"]');
      var prev = ph.querySelector(".photo-preview");
      var img = prev.querySelector("img");
      var url = null;
      var clear = function () {
        if (url) URL.revokeObjectURL(url);
        url = null; input.value = ""; img.removeAttribute("src"); prev.hidden = true;
      };
      input.addEventListener("change", function () {
        var file = input.files && input.files[0];
        if (!file || !/^image\//.test(file.type)) { clear(); return; }
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(file);
        img.src = url; prev.hidden = false;
      });
      ph.querySelector("[data-photo-clear]").addEventListener("click", function () { clear(); input.focus(); });
    }
  });
})();
