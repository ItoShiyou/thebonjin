"""ページごとの SEO・AIO 用の <head> を書き換える。
使い方: python3 scripts/seo.py   （BASE を変えれば独自ドメインに一括で切り替わる）"""
import json, re, html, pathlib
BASE = "https://itoshiyou.github.io/thebonjin/"
ROOT = pathlib.Path(__file__).resolve().parent.parent
ORG_ID = BASE + "#org"
JP = {"@type": "Country", "name": "日本"}
BONJINS = "https://itoshiyou.github.io/bonjins/"  # 学生団体 Bonjins（凡人ズ）のサイト（別リポジトリ ItoShiyou/bonjins）
BONJINS_ORG = {"@type": "Organization", "@id": BONJINS + "#org", "name": "Bonjins", "alternateName": ["凡人ズ", "ボンジンズ"], "url": BONJINS,
  "description": "宮崎の学生団体。大学生がアイデアソンやハッカソンを企画している。", "sameAs": ["https://www.instagram.com/gakuseidantai.bonjins/"]}
ORG = {
  "@type": "Organization", "@id": ORG_ID, "name": "THE BONJIN", "alternateName": ["ザ・ボンジン", "凡人"],
  "url": BASE, "logo": BASE + "assets/logo.jpg", "contactPoint": {"@type": "ContactPoint", "contactType": "仕事の依頼・相談", "url": BASE + "web.html#contact", "areaServed": "JP", "availableLanguage": "ja"},
  "description": "宮崎を拠点に、ゲームとアプリを作る学生の開発集団。ホームページ・名刺の制作、AIでの業務改善、iPhoneアプリ・ゲーム開発を全国からオンラインで受け付けている。",
  "address": {"@type": "PostalAddress", "addressRegion": "宮崎県", "addressCountry": "JP"},
  "areaServed": JP,
  "member": [{"@id": BASE + "members/ozono.html#person"}, {"@id": BASE + "members/gitpullpull.html#person"}],
  "sameAs": ["https://line.me/R/ti/p/@629zrowt", "https://github.com/ItoShiyou/thebonjin", "https://share.google/ikNIIgEaK2S2IRcun"],
}
OZONO = {"@type": "Person", "@id": BASE + "members/ozono.html#person", "name": "尾薗圭亮", "image": BASE + "assets/ozono-hedgehog.jpg", "alternateName": "OZONO KEITO",
  "jobTitle": "THE Bonjin代表・学生団体 Bonjins（凡人ズ）代表", "memberOf": [{"@id": ORG_ID}, {"@id": BONJINS + "#org"}], "affiliation": {"@type": "CollegeOrUniversity", "name": "宮崎大学 医学部医学科"},
  "alumniOf": {"@type": "CollegeOrUniversity", "name": "電気通信大学"}, "worksFor": {"@id": ORG_ID},
  "sameAs": ["https://x.com/itoushiyou", "https://www.instagram.com/keito_ozono/", "https://github.com/itoshiyou", "https://note.com/kohs2021"]}
UBU = {"@type": "Person", "@id": BASE + "members/gitpullpull.html#person", "name": "生方", "alternateName": "gitpullpull",
  "jobTitle": "技術的サポート", "affiliation": {"@type": "CollegeOrUniversity", "name": "東洋大学"}, "worksFor": {"@id": ORG_ID},
  "award": "人工知能学会 全国大会優秀賞（2026・単著）",
  "sameAs": ["https://x.com/gitpullpull", "https://github.com/gitpullpull", "https://arxiv.org/abs/2602.21786"]}
APPS = [("ロウソク行脚","https://apps.apple.com/jp/app/id6822286730","GameApplication"),("光の窓割り","https://apps.apple.com/jp/app/id6824348602","GameApplication"),
  ("Focus Wave","https://apps.apple.com/jp/app/id6824796019","LifestyleApplication"),("おもいで百貨店","https://apps.apple.com/jp/app/id6829372905","GameApplication"),
  ("ハンダン","https://apps.apple.com/jp/app/id6831944228","EducationalApplication"),("つみあげ出前","https://apps.apple.com/jp/app/id6829997215","GameApplication")]

def service(name, stype, desc, url, price=None, audience=None):
    d = {"@type": "Service", "@id": url + "#service", "name": name, "serviceType": stype, "description": desc,
         "provider": {"@id": ORG_ID}, "areaServed": JP, "url": url,
         "availableChannel": {"@type": "ServiceChannel", "serviceUrl": url + "#contact", "name": "フォーム・メール・オンライン"}}
    if price: d["offers"] = {"@type": "Offer", "price": str(price), "priceCurrency": "JPY", "url": url, "availability": "https://schema.org/InStock"}
    if audience: d["audience"] = {"@type": "Audience", "audienceType": audience}
    return d

PAGES = {
 "index.html": dict(path="", crumb=None,
   title="THE BONJIN｜宮崎の学生開発集団 — 名刺・ホームページ・アプリ制作（全国オンライン対応）",
   desc="宮崎の学生開発集団 THE BONJIN。名刺×ホームページ（税込7,500円・学割4,980円）、ホームページ制作、中小企業のAI業務改善、iPhoneアプリ・ゲーム開発。全国どこからでもオンラインで相談できます。",
   extra=lambda u: [ORG, OZONO, UBU, {"@type": "WebSite", "@id": BASE + "#website", "url": BASE, "name": "THE BONJIN", "inLanguage": "ja", "publisher": {"@id": ORG_ID}},
     {"@type": "OfferCatalog", "name": "THE BONJIN の事業", "itemListElement": [
       {"@type": "Offer", "itemOffered": {"@id": BASE + "web.html#service"}, "price": "7500", "priceCurrency": "JPY"},
       {"@type": "Offer", "itemOffered": {"@id": BASE + "student.html#service"}, "price": "4980", "priceCurrency": "JPY"},
       {"@type": "Offer", "itemOffered": {"@id": BASE + "ai.html#service"}},
       {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "ホームページ制作（応相談）"}},
       {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "iPhoneアプリ開発"}},
       {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "ゲーム開発"}},
       {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "Tシャツ制作（準備中）"}}]}]),
 "web.html": dict(path="web.html", crumb="名刺 × ホームページ",
   title="名刺とホームページ制作 税込7,500円｜全国オンライン対応 — THE BONJIN",
   desc="名刺とホームページを同じデザインで制作。税込7,500円（名刺100枚の印刷・送料込み・修正2回まで）。宮崎の学生開発集団 THE BONJIN が、全国どこからでもオンラインで対応します。相談は無料。",
   extra=lambda u: [service("名刺×ホームページ同時制作", "名刺・ホームページ制作", "名刺とスマホ向けホームページを同じデザインでつくる。名刺100枚の印刷・送料込み、修正2回まで。", u, 7500, "個人・フリーランス・店舗・中小企業")]),
 "student.html": dict(path="student.html", crumb="学割 名刺＋ホームページ",
   title="学割 名刺＋ホームページ 税込4,980円｜学生・新社会人向け・全国対応 — THE BONJIN",
   desc="学生・新社会人のための、名刺とホームページのセット。学割 税込4,980円ポッキリ（名刺100枚の印刷・送料込み）、修正2回まで。宮崎の学生開発集団 THE BONJIN が、全国どこからでもオンラインで受け付けます。",
   extra=lambda u: [service("学割 名刺＋ホームページ", "名刺・ホームページ制作（学割）", "学生・新社会人向けの名刺とホームページのセット。名刺100枚の印刷・送料込み、修正2回まで、独自ドメインなし。", u, 4980, "学生・新社会人")]),
 "ai.html": dict(path="ai.html", crumb="AI業務改善支援",
   title="中小企業のAI業務改善支援｜初回ヒアリング無料・全国オンライン対応 — THE BONJIN",
   desc="中小企業の現場の困りごとを聞き、AIで試せる仕事を一緒に選びます。まず一つの業務で試し、社内で使えるテンプレートと手順書にまとめます。初回ヒアリング無料、全国オンライン対応（宮崎県内は対面も可）。",
   extra=lambda u: [service("AI業務改善支援", "中小企業向けAI活用・業務改善の支援", "現場の困りごとを聞き取り、AIで試せる業務を選んで試作し、社内で使えるテンプレートと手順書にまとめる。初回ヒアリング無料。", u, None, "中小企業")]),
 "apps.html": dict(path="apps.html", crumb="アプリ",
   title="アプリ一覧（App Store 公開中6本）— THE BONJIN",
   desc="THE BONJIN の尾薗圭亮が App Store で公開中のiPhoneアプリ全6本。ロウソク行脚、光の窓割り、Focus Wave、おもいで百貨店、ハンダン、つみあげ出前。アプリ・ゲームの開発依頼も受け付けています。",
   extra=lambda u: [{"@type": "ItemList", "name": "App Store 公開中のアプリ", "itemListElement": [
     {"@type": "ListItem", "position": i + 1, "item": {"@type": "MobileApplication", "name": n, "url": l, "applicationCategory": c, "operatingSystem": "iOS", "author": {"@id": BASE + "members/ozono.html#person"}}}
     for i, (n, l, c) in enumerate(APPS)]}]),
 "works/site.html": dict(path="works/site.html", crumb="制作事例：このサイトのつくり方",
   title="制作事例：THE BONJIN 公式サイトのつくり方｜ホームページ制作 — THE BONJIN",
   desc="学生開発集団 THE BONJIN が自分たちの公式サイトをつくった事例。事業の整理、セピアのデザイン、WebGLの作品、専用ページ3本、フォームからのメール送信、構造化データとSearch Consoleまで、約1週間・サーバー代0円で公開した手順を書いています。",
   extra=lambda u: [{"@type": "Article", "@id": u + "#article", "headline": "このサイトの、つくり方。", "about": {"@id": BASE + "web.html#service"}, "author": {"@id": ORG_ID}, "publisher": {"@id": ORG_ID}, "datePublished": "2026-11-26", "inLanguage": "ja", "url": u, "image": BASE + "assets/poster2.png"}]),
 "members/ozono.html": dict(path="members/ozono.html", crumb="尾薗圭亮",
   title="尾薗圭亮（宮崎大学医学部）— THE BONJIN",
   desc="尾薗圭亮（OZONO KEITO）。宮崎大学医学部医学科。THE BONJIN 代表、学生団体 Bonjins（凡人ズ）代表。App Store に自作アプリ6本を公開中。",
   extra=lambda u: [dict(OZONO, url=u), BONJINS_ORG]),
 "ideathon.html": dict(path="ideathon.html", crumb="宮崎AIアイデアソン",
   title="宮崎AIアイデアソン 2026年12月20日（日）｜大学生・参加無料・宮崎大学＋オンライン",
   desc="大学生が社会・企業の課題を考え、生成AIを使ったアプリ制作を体験。2026年12月20日（日）13:00〜17:00、宮崎大学とオンライン（Google Meet）で開催。参加無料、主催は学生団体 Bonjins（凡人ズ）。",
   image=BONJINS + "assets/og-ideathon.jpg",
   extra=lambda u: [BONJINS_ORG, {"@type": "Event", "@id": BONJINS + "ideathon/#event", "name": "宮崎AIアイデアソン",
     "description": "大学生が企業から出されたお題に案を考えて発表し、後半は生成AIを使ってアプリを試作するイベント。初心者向け、参加無料。",
     "startDate": "2026-12-20T13:00:00+09:00", "endDate": "2026-12-20T17:00:00+09:00",
     "eventStatus": "https://schema.org/EventScheduled", "eventAttendanceMode": "https://schema.org/MixedEventAttendanceMode",
     "location": [{"@type": "Place", "name": "宮崎大学", "address": {"@type": "PostalAddress", "addressLocality": "宮崎市", "addressRegion": "宮崎県", "addressCountry": "JP"}},
                  {"@type": "VirtualLocation", "name": "Google Meet", "url": BONJINS + "ideathon/"}],
     "image": [BONJINS + "assets/og-ideathon.jpg"], "isAccessibleForFree": True, "inLanguage": "ja",
     "organizer": {"@id": BONJINS + "#org"}, "contributor": {"@id": ORG_ID}, "url": BONJINS + "ideathon/", "sameAs": u,
     "offers": {"@type": "Offer", "price": "0", "priceCurrency": "JPY", "availability": "https://schema.org/InStock", "url": BONJINS + "ideathon/#join", "validThrough": "2026-12-19T23:59:00+09:00"}}]),
 "members/gitpullpull.html": dict(path="members/gitpullpull.html", crumb="生方（gitpullpull）",
   title="生方（gitpullpull）— THE BONJIN",
   desc="生方（東洋大学）。gitpullpull 名義で活動する ML Engineer。小型LLMの推論効率化「D-CoT」で人工知能学会 全国大会優秀賞（2026・単著）。THE BONJIN では技術的サポートを担当。",
   extra=lambda u: [dict(UBU, url=u)]),
}

# ---- BONJIN TOOLS（無料のツール集）：題名と説明は各ページの <title> と description をそのまま使う ----
# まだどこからもリンクしない（修正が終わったら True にして、sitemap と llms.txt に載せる）
TOOLS_LISTED = True
TOOLS = [("photo", "写真に、枠を。"), ("qr", "デザインQR"), ("collage", "写真コラージュ"), ("futatsu", "ふたつの言葉"),
         ("hanko", "ハンコメーカー"), ("dot", "写真をドット絵に"), ("nenga", "年賀状とカレンダー"), ("text", "テキスト整形"),
         ("ascii", "動画を文字に")]
def _head(f):
    t = (ROOT / f).read_text(encoding="utf-8")
    return (html.unescape(re.search(r"<title>(.*?)</title>", t, re.S).group(1)),
            html.unescape(re.search(r'<meta name="description" content="([^"]*)">', t).group(1)))
def _app(name, u, desc):
    return {"@type": "WebApplication", "@id": u + "#app", "name": name, "url": u, "description": desc, "applicationCategory": "MultimediaApplication",
            "operatingSystem": "ブラウザ（Windows・Mac・iPhone・Android）", "isAccessibleForFree": True, "inLanguage": "ja",
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "JPY"}, "provider": {"@id": ORG_ID}}
_t, _d = _head("tools/index.html")
PAGES["tools/index.html"] = dict(path="tools/", crumb="BONJIN TOOLS", title=_t, desc=_d, image=BASE + "tools/og/tools.png",
  extra=lambda u: [{"@type": "ItemList", "name": "BONJIN TOOLS", "itemListElement": [
    {"@type": "ListItem", "position": i + 1, "url": BASE + f"tools/{k}/", "name": n} for i, (k, n) in enumerate(TOOLS)]}])
for _k, _n in TOOLS:
    _t, _d = _head(f"tools/{_k}/index.html")
    _og = f"tools/og/{_k}.png" if (ROOT / f"tools/og/{_k}.png").exists() else "tools/og/tools.png"  # 専用の画像がないツールは一覧の画像
    PAGES[f"tools/{_k}/index.html"] = dict(path=f"tools/{_k}/", crumb=_n, title=_t, desc=_d, image=BASE + _og,
      extra=(lambda n, d: (lambda u: [_app(n, u, d)]))(_n, _d))

def faq(text):
    qs = re.findall(r"<details><summary>(.*?)</summary>(.*?)</details>", text, re.S)
    clean = lambda h: html.unescape(re.sub(r"<[^>]+>", "", h)).strip()
    return [{"@type": "Question", "name": clean(q), "acceptedAnswer": {"@type": "Answer", "text": clean(a)}} for q, a in qs]

for f, d in PAGES.items():
    p = ROOT / f; s = p.read_text(encoding="utf-8")
    url = BASE + d["path"]
    graph = d["extra"](url)
    g = {"@type": "WebPage", "@id": url + "#webpage", "url": url, "name": d["title"], "description": d["desc"], "inLanguage": "ja", "isPartOf": {"@id": BASE + "#website"}, "about": {"@id": ORG_ID}}
    graph.append(g)
    if d["crumb"]:
        graph.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "THE BONJIN", "item": BASE},
            {"@type": "ListItem", "position": 2, "name": d["crumb"], "item": url}]})
    q = faq(s)
    if q: graph.append({"@type": "FAQPage", "@id": url + "#faq", "mainEntity": q})
    ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    e = html.escape
    s = re.sub(r"<title>.*?</title>", "<title>" + e(d["title"], False) + "</title>", s, count=1, flags=re.S)
    s = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="' + e(d["desc"]) + '">', s, count=1)
    s = re.sub(r"\n[ \t]*<link rel=\"canonical\"[^>]*>", "", s)
    s = s.replace('<meta property="og:type"', '<link rel="canonical" href="' + url + '">\n<meta property="og:type"', 1)
    s = re.sub(r'<meta property="og:title" content="[^"]*">', '<meta property="og:title" content="' + e(d["title"]) + '">', s, count=1)
    s = re.sub(r'<meta property="og:description" content="[^"]*">', '<meta property="og:description" content="' + e(d["desc"]) + '">', s, count=1)
    s = re.sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="' + url + '">', s, count=1)
    s = re.sub(r'<meta property="og:image" content="[^"]*">', '<meta property="og:image" content="' + d.get("image", BASE + "assets/poster2.png") + '">', s, count=1)
    s = re.sub(r'\n<script type="application/ld\+json">.*?</script>', "", s, flags=re.S)
    s = s.replace("</head>", '<script type="application/ld+json">' + ld + "</script>\n</head>", 1)
    p.write_text(s, encoding="utf-8")
    print(f, "faq:", len(q))

# ---- robots.txt / sitemap.xml / llms.txt ----
import datetime
today = datetime.date.today().isoformat()
pri = {"ideathon.html": "0.8", "": "1.0", "web.html": "0.9", "student.html": "0.9", "ai.html": "0.9", "works/site.html": "0.8", "apps.html": "0.6", "tools/": "0.8"}
(ROOT / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
    f"  <url><loc>{BASE + d['path']}</loc><lastmod>{today}</lastmod><priority>{pri.get(d['path'], '0.7' if d['path'].startswith('tools/') else '0.5')}</priority></url>\n" for d in PAGES.values() if TOOLS_LISTED or not d['path'].startswith('tools/')) + "</urlset>\n", encoding="utf-8")
(ROOT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nDisallow: /shots/\n\nSitemap: {BASE}sitemap.xml\n", encoding="utf-8")
# llms.txt は手で直したら、ここも同じ内容にそろえる（実行のたびにこの文面で上書きされる）
TOOLS_LLMS = f"""
## BONJIN TOOLS（無料のツール集）

[BONJIN TOOLS]({BASE}tools/)：登録なし・広告なし・無料。写真や文字はブラウザの中だけで処理し、外に送らない。

- [写真に、枠を。（ポラロイド・フィルム・日付入りの写真フレーム）]({BASE}tools/photo/)
- [デザインQR（色・点の形・真ん中の絵文字やロゴ、Wi-Fi対応）]({BASE}tools/qr/)
- [写真コラージュ（2〜9枚を1枚に）]({BASE}tools/collage/)
- [ふたつの言葉（角度で読みが変わる文字の動画）]({BASE}tools/futatsu/)
- [ハンコメーカー（丸印・角印・小判・日付印、透明PNG）]({BASE}tools/hanko/)
- [写真をドット絵に]({BASE}tools/dot/)
- [年賀状とカレンダー（2027年 未年、祝日入り）]({BASE}tools/nenga/)
- [テキスト整形（全角半角・空白・改行・ひらがなカタカナ）]({BASE}tools/text/)
- [動画を文字に（MP4をASCIIアートの動画に。白黒・カラー）]({BASE}tools/ascii/)
"""
(ROOT / "llms.txt").write_text(f"""# THE BONJIN（ザ・ボンジン）

> 宮崎を拠点に、ゲームとアプリを作る学生の開発集団。名刺とホームページの制作、中小企業のAI業務改善、iPhoneアプリ・ゲーム開発を、全国からオンラインで受け付けている（宮崎県内は対面も可）。相談は無料。

- 拠点：宮崎県（宮崎大学）／東京
- 対応エリア：日本全国（オンライン）
- 相談の窓口：各サービスページの相談フォーム（例：{BASE}web.html#contact）
- 公式LINE：https://line.me/R/ti/p/@629zrowt
- Google マップ（ビジネスプロフィール）：https://share.google/ikNIIgEaK2S2IRcun

## サービスと料金

- [名刺 × ホームページ]({BASE}web.html)：名刺とスマホ向けホームページを同じデザインで制作。税込7,500円（名刺100枚の印刷・送料込み、修正2回まで、独自ドメインは含まない）。会社のホームページ単体は応相談。
- [学割 名刺＋ホームページ]({BASE}student.html)：学生・新社会人向け。税込4,980円ポッキリ（名刺100枚の印刷・送料込み、修正2回まで、独自ドメインなし）。
- [AI業務改善支援]({BASE}ai.html)：中小企業向け。現場の困りごとを聞き取り、AIで試せる業務を一つ選んで試作し、社内で使えるテンプレートと手順書にまとめる。初回ヒアリング無料。使うツールが決まっていなくても相談できる。
- アプリ開発・ゲーム開発・システム開発：企画から App Store 公開まで。料金は応相談。
- Tシャツ制作：準備中。
{TOOLS_LLMS if TOOLS_LISTED else ''}
## イベント・関係する団体

- [宮崎AIアイデアソン]({BASE}ideathon.html)：2026年12月20日（日）13:00〜17:00、宮崎大学とオンライン（Google Meet）。大学生なら誰でも参加無料、申込締切は12月19日。主催は学生団体 Bonjins、THE BONJIN は告知に協力。
- [学生団体 Bonjins（凡人ズ）]({BONJINS})：宮崎の学生団体。大学生がアイデアソンやハッカソンを企画している。代表は尾薗圭亮。詳しくは {BONJINS}llms.txt

## 実績

トップページの「実績・目録」（{BASE}#products）と同じ内容。公開しているもの12点。

### ホームページ・名刺
- [THE BONJIN 公式サイト]({BASE}works/site.html)：企画・文章・デザイン・実装まで。約1週間、サーバー代0円で公開（制作事例あり）
- [大学院生の名刺とプロフィールページ（ご依頼の制作物）]({BASE}works/card-sample/)：ヒアリングから作った名刺と、QRコードで開くスマホ用ページ。名前・大学名は架空に変えて掲載
- [尾薗圭亮の名刺ページ](https://itoshiyou.github.io/business-card/index.html)：名刺のQRコードから開く、スマホ用のプロフィールページ
- [page.gitpullpull.me](https://page.gitpullpull.me)：メンバーの活動・研究・連絡先をまとめたリンク集

### アプリ（App Store 公開中）
- [Focus Wave](https://apps.apple.com/jp/app/id6824796019)：環境音アプリ
- [ハンダン](https://apps.apple.com/jp/app/id6831944228)：日常の判断の考え方を学ぶ学習アプリ

### ゲーム（App Store 公開中）
- [ロウソク行脚](https://apps.apple.com/jp/app/id6822286730)：パズル・全6章150ステージ
- [光の窓割り](https://apps.apple.com/jp/app/id6824348602)：パズル・全66面
- [つみあげ出前](https://apps.apple.com/jp/app/id6829997215)：パズル・全8店
- [おもいで百貨店](https://apps.apple.com/jp/app/id6829372905)：ドット絵の放置ゲーム

### 学習・試験対策
- [肉眼解剖学本試験 (beta)](https://plicy.net/User/76215)：医学生向けの解剖学試験対策（plicy、BETA）

### 研究・受賞
- [D-CoT（小型LLMの推論効率化）](https://arxiv.org/abs/2602.21786)：2026年度 人工知能学会全国大会 優秀賞（単著、メンバー gitpullpull）

### これから（制作中・数に含めない）
- The Taling.（AIが日々の記録をビジュアル小説にするライフログ）
- 投資学習・ひだまりルーム（AIコンパニオンと株価を学ぶ）
- LINEスタンプ生成パイプライン（市場分析→画像生成→リサイズを5分で自動化）
- 骨学試験対策システム（医学部の試験対策）

## メンバー

- [尾薗圭亮]({BASE}members/ozono.html)：THE BONJIN 代表、学生団体 Bonjins（凡人ズ）代表。宮崎大学医学部医学科。
- [生方]({BASE}members/gitpullpull.html)：技術的サポート。東洋大学。gitpullpull 名義でも活動。
- サブメンバー：梶川、gitpullpull、伊藤しよう

## よくある質問

- 宮崎県外からでも頼める？ → はい。やりとりはフォーム・メール・オンラインで行い、全国から受け付ける。
- 文章や写真がなくても頼める？ → はい。何を載せるかの整理から一緒に考える。
- 学生に任せて大丈夫？ → 聞き取り・試作・説明は学生チームが担当する。詳しくは各ページの「よくある質問」を参照。
""", encoding="utf-8")
