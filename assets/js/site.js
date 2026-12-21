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
        cta.setAttribute("href", "../urunler/" + key + "/");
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
})();
