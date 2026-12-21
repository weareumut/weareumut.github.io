#!/usr/bin/env python3
"""UMUT statik site üreticisi.

Kaynak: _src/<dil>/**/index.html (+ _src/partials). Çıktı: depo kökü.
Her sayfanın başındaki yorum bloğu meta verisini taşır:
  title / description / nav (ana menüde etkin bölüm) / noindex
{{root}} göreli kök yoluna dönüşür; böylece site herhangi bir alt dizinde de çalışır.
Ürün sayfaları _src/data/products.json verisinden _src/<dil>/_product.html şablonuyla üretilir.

Kullanım:
  python3 _tools/build.py            # depo köküne yazar
  python3 _tools/build.py --preview DIR   # dizin bağlantılarını index.html'e çevirerek DIR'e yazar
"""
import json, os, re, shutil, sys, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "_src")
LANGS = {"tr": {"dir": "ltr", "prefix": ""}}  # Site yalnız Türkçedir.

def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()

def parse(text):
    m = re.match(r"<!--\n(.*?)\n-->\n", text, re.S)
    meta = {}
    if m:
        for line in m.group(1).splitlines():
            if ":" in line:
                k, v = line.split(":", 1)
                meta[k.strip()] = v.strip()
        text = text[m.end():]
    return meta, text

def render(tpl, ctx):
    def rep(m):
        key = m.group(1)
        return str(ctx.get(key, m.group(0)))
    return re.sub(r"\{\{(\w+)\}\}", rep, tpl)

SITE_URL = "https://weareumut.github.io/"  # proje sahibince onaylı alan adı; QR bu adrese gider

def page(out_rel, meta, body, lang, preview):
    depth = out_rel.count("/")
    root = "../" * depth
    head, foot = read(os.path.join(SRC, "partials/head.html")), read(os.path.join(SRC, "partials/foot.html"))
    extra = ""
    if meta.get("noindex"):
        extra += '\n<meta name="robots" content="noindex">'
    if not preview and not meta.get("noindex"):
        url = SITE_URL + (out_rel[:-len("index.html")] if out_rel.endswith("index.html") else out_rel)
        extra += '\n<link rel="canonical" href="%s">' % url
    if preview:
        extra += '\n<script>document.documentElement.setAttribute("data-index-links","1")</script>'
        extra += '\n<meta name="claude:search" content="UMUT web sitesinin inceleme önizlemesi: sokak hayvanları için mama ürünleri, %20 sosyal taahhüt, gıda güvenliği ve bağış yolculuğu. Beyaz, bej ve yeşil kurumsal renklerle Türkçe arayüz.">'
    ctx = {"root": root, "title": html.escape(meta.get("title", "UMUT"), quote=True),
           "description": html.escape(meta.get("description", ""), quote=True),
           "lang": lang, "dir": LANGS[lang]["dir"], "extra_head": extra}
    # Alt gezinme parçaları: {{subnav:ad}} -> partials/subnav-ad.html
    body = re.sub(r"\{\{subnav:(\w+)\}\}", lambda m: read(os.path.join(SRC, f"partials/subnav-{m.group(1)}.html")).rstrip("\n"), body)
    out = render(head, ctx) + render(body, ctx) + render(foot, ctx)
    sub = meta.get("sub")
    if sub:
        out = out.replace(f'data-sub="{sub}">', f'data-sub="{sub}" aria-current="page">', 1)
    # Kişisel arşiv fotoğrafları: küçük ekranlar için boyutlandırılmış türev (srcset)
    def srcset(m):
        tag, base, name = m.group(0), m.group(1), m.group(2)
        if "srcset=" in tag:
            return tag
        return tag.replace(f'src="{base}real/{name}.webp"',
            f'src="{base}real/{name}.webp" srcset="{base}derived/{name}-540.webp 540w, {base}real/{name}.webp 1080w" sizes="(max-width: 560px) 92vw, 440px"')
    out = re.sub(r'<img[^>]*src="([^"]*?)real/([\w-]+)\.webp"[^>]*>', srcset, out)
    nav = meta.get("nav")
    if nav:
        out = out.replace(f'data-nav="{nav}">', f'data-nav="{nav}" aria-current="page">', 1)
    out = out.replace('href=""', 'href="./"')
    if preview:
        # Önizleme barındırıcısı dizin dizinlerini çözmez: bağlantıları index.html'e yönlendir
        def fix(m):
            url = m.group(2)
            if url.startswith(("http", "#", "mailto:")) or "." in url.split("/")[-1].split("#")[0]:
                return m.group(0)
            base, _, frag = url.partition("#")
            if base in ("", "./"):
                base = ""
            if base and not base.endswith("/"):
                return m.group(0)
            return f'{m.group(1)}="{base}index.html{("#" + frag) if frag else ""}"'
        out = re.sub(r'(href)="([^"]*)"', fix, out)
    return out

def products_pages(lang):
    data = json.loads(read(os.path.join(SRC, "data/products.json")))
    tpl_meta, tpl = parse(read(os.path.join(SRC, lang, "_product.html")))
    items = data["products"]
    for p in items:
        sibling = next(x for x in items if x["family_slug"] == p["family_slug"] and x["slug"] != p["slug"])
        others = [x for x in items if x["slug"] != p["slug"]]
        other_cards = "\n".join(
            f'''          <li class="mini-card"><a href="{{{{root}}}}urunler/{x["slug"]}/">
            <span class="thumb"><img src="{{{{root}}}}assets/img/derived/{x["label_img"][:-5]}-420.webp" width="{x["label_w"]}" height="{x["label_h"]}" alt="" loading="lazy"></span>
            <span class="mini-txt"><span class="fam">{x["family"]}</span><span>{x["species"]} · {x["type"]}</span><span class="w">{x["weight"]}</span></span></a></li>'''
            for x in others)
        ctx = dict(p)
        ctx.update({
            "sib_slug": sibling["slug"], "sib_species": sibling["species"], "sib_weight": sibling["weight"],
            "other_cards": other_cards,
            "species_icon": "icon-kedi.svg" if p["species_slug"] == "kedi" else "icon-kopek.svg",
            "kedi_current": 'aria-current="page"' if p["species_slug"] == "kedi" else "",
            "kopek_current": 'aria-current="page"' if p["species_slug"] == "kopek" else "",
            "kedi_href": p["slug"] if p["species_slug"] == "kedi" else sibling["slug"],
            "kopek_href": p["slug"] if p["species_slug"] == "kopek" else sibling["slug"],
        })
        body = render(tpl, {k: v for k, v in ctx.items() if k != "root"})
        meta = {"title": f'UMUT | {p["family"]} — {p["title"]}', "description": p["short"], "nav": "urunler"}
        yield f'urunler/{p["slug"]}/index.html', meta, body

ALAN = {"beslenme": "Beslenme", "tedavi": "Tedavi ve Bakım", "acil": "Acil Destek"}
KAYNAK = {"dis": "Dış Kuruluş Raporu"}
MISSING = "Bu bilgi kaynak raporda belirtilmemiştir."
EXT_NOTE = ("Bu çalışma, belirtilen dış kuruluşun raporuna dayanmaktadır; "
            "UMUT’a ait gerçekleşmiş bir bağış veya saha faaliyeti değildir.")

def report_cards():
    """Etki Raporları ortak arşivi: yalnız _src/data/reports.json içindeki doğrulanmış kayıtlar."""
    path = os.path.join(SRC, "data/reports.json")
    items = json.loads(read(path)).get("reports", []) if os.path.exists(path) else []
    e = lambda v: html.escape(str(v), quote=True)
    miss = '<span class="missing">' + MISSING + '</span>'
    cards = []
    for r in items:
        def val(k):
            return e(r[k]) if r.get(k) else miss
        def link(k, label):
            if not r.get(k):
                return miss
            return '<a class="text-link" href="%s" target="_blank" rel="noopener">%s</a>' % (e(r[k]), label)
        alan = r.get("alan") or []
        alan = [alan] if isinstance(alan, str) else alan
        alan = [a for a in alan if a in ALAN]
        rows = [("Bölge", val("bolge")), ("Destek Türü", e(" · ".join(ALAN[a] for a in alan)) if alan else miss),
                ("Faaliyet Tarihi", val("faaliyet_tarihi")), ("Rapor Tarihi", val("rapor_tarihi")),
                ("Durum", val("durum")), ("Ayrılan Bütçe", val("butce")), ("Harcama Detayları", val("harcama")),
                ("Saha Görselleri", val("gorseller")), ("Faaliyet Raporu", link("rapor_url", "Faaliyet Raporu")),
                ("Kaynak", link("kaynak_url", "Kaynak Raporu İncele"))]
        dl = "".join("<div><dt>%s</dt><dd>%s</dd></div>" % (k, v) for k, v in rows)
        src = e(KAYNAK.get(r.get("kaynak_turu"), "")) + ((" · " + e(r["kurulus"])) if r.get("kurulus") else "")
        note = '<p class="ext-note">%s</p>' % EXT_NOTE if r.get("kaynak_turu") == "dis" else ""
        cards.append('        <article class="report-card" data-alan="%s">\n'
                     '          <p class="src-tag">%s</p>\n          <h2>%s</h2>\n%s'
                     '          <dl class="spec report-spec">%s</dl>\n          %s\n        </article>'
                     % (e(" ".join(alan)), src, e(r.get("baslik", "")),
                        ('          <p class="report-sum">%s</p>\n' % e(r["ozet"])) if r.get("ozet") else "", dl, note))
    return "\n".join(cards), ("" if not cards else " hidden")

def build(out_dir, preview=False):
    written = []
    for lang, conf in LANGS.items():
        base = os.path.join(SRC, lang)
        jobs = []
        for dp, _, files in os.walk(base):
            for fn in files:
                if not fn.endswith(".html") or fn.startswith("_"):
                    continue
                rel = os.path.relpath(os.path.join(dp, fn), base).replace(os.sep, "/")
                meta, body = parse(read(os.path.join(dp, fn)))
                if "{{report_cards}}" in body:
                    cards, hidden = report_cards()
                    body = body.replace("{{report_cards}}", cards).replace("{{empty_hidden}}", hidden)
                jobs.append((conf["prefix"] + rel, meta, body))
        if os.path.exists(os.path.join(base, "_product.html")):
            for rel, meta, body in products_pages(lang):
                jobs.append((conf["prefix"] + rel, meta, body))
        for rel, meta, body in jobs:
            if rel == "404.html":
                continue
            out = page(rel, meta, body, lang, preview)
            path = os.path.join(out_dir, rel)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path, "w", encoding="utf-8") as f:
                f.write(out)
            written.append(rel)
        # 404: GitHub Pages her derinlikte sunar, bu yüzden kökten mutlak yollar
        meta, body = parse(read(os.path.join(base, "404.html")))
        out = page("404.html", meta, body, lang, preview)
        if not preview:
            out = re.sub(r'(href|src)="(?!/|#|https?:)(?:\./)?([^"]*)"', r'\1="/\2"', out)
            with open(os.path.join(out_dir, "404.html"), "w", encoding="utf-8") as f:
                f.write(out)
            written.append("404.html")
    return written

if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "--preview":
        dst = os.path.abspath(sys.argv[2])
        for d in ("assets",):
            if os.path.exists(os.path.join(dst, d)):
                shutil.rmtree(os.path.join(dst, d))
            shutil.copytree(os.path.join(ROOT, d), os.path.join(dst, d))
        print("\n".join(build(dst, preview=True)))
    else:
        print("\n".join(build(ROOT)))
