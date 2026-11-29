# THE BONJIN — site v1 (VOL.0)

静的サイト。ビルド不要で、そのまま Vercel 無料枠に置ける構成（GitHub Pages でも動く）。

## v3（2026-11-12 追加）
- **背景＝九十度**: `art/02-kyujudo/index.html?bg=1` を全画面固定の背景にし、ページのスクロール（postMessage の `bonjin-scroll`）で墨が回る。ページ全体で2往復（凡人→途中→凡人→途中→凡人）。本文は半透明の紙（.veil）の上に載る。WebGL2なし／reduced-motion では背景がインク動画 v2 に差し替わる。
- **九十度のドラッグ確定**: 単体表示では、強くドラッグして離すとバネで戻らず、投げた方向へ次の読みまで回り切る（90°、または長い側を通る270°）。閾値は |hand.yaw| ≥ 0.45。
- **ロゴ**: 右下の隅に動画ロゴ（assets/logo-anim.mp4、読み込み時に一度だけ描画、multiply 合成）。静止画は assets/logo.jpg。
- **表紙でも触れる**: 背景モードでもドラッグ（回す）とタップ（打つ）は有効。カバーは pointer-events を透過させ、作品側は touch-action: pan-y（縦スクロールはブラウザに渡す）。強く投げると次の読みまで回り切って少し留まり、やがてスクロールの角度へ戻る（excursion）。ヒント表記は「まわす ／ 打つ ／ スクロール」。
- **apps.html**: 尾薗圭亮の App Store アプリ全6本（アイコン・スクリーンショットは assets/apps/ に自前収録、出典は iTunes Lookup API）。台帳（目録）の文法でゼロベース再構築済み（2026-11-12）: №＋極小メタ＋巨大な名前（=ストアへのリンク）、スクリーンショットは直角のコンタクトシート、ボタンなし。
- **members/ozono.html / members/gitpullpull.html**: メンバー紹介ページ。名簿の詳細からリンクされる。台帳の1行をページに拡大した形（巨大な名前、罫線のリンク行、尾薗の作品はテキスト目録）。
- **ドグマ監査（2026-11-12）**: DOGMA.md／STEAL-LIST.md で再点検。本文フォントの Inter を廃し Zen Kaku Gothic New に（DOGMA §1-7）。apps.html の App Store ボタン×6 をゴースト化し、橙の主アクションは申込ボタン1つに限定（オレンジ配給制）。活動ログに打ち消し線の編集痕跡を実装（~~旧文~~ → <s>、計~~3本~~6本)。禁止語・href="#" はゼロ件を確認。

## v10（2026-11-29 追加：BONJIN TOOLS）
- `tools/`（/tools/）：無料のツール集「BONJIN TOOLS — 凡人の、道具箱。」。登録なし・広告なし。写真も文字もブラウザの中だけで処理し、外へ送らない（`fetch` は同じサイトの見本写真を読むときだけ）。
  01 写真に、枠を。（photo）／02 デザインQR（qr）／03 写真コラージュ（collage）／04 ふたつの言葉（futatsu）／05 ハンコメーカー（hanko）／06 写真をドット絵に（dot）／07 年賀状とカレンダー（nenga）／08 テキスト整形（text）。
- 共通：見た目は `tools/tools.css`、部品（保存・共有・見本写真・色味）は `tools/bt.js`。入口ページの絵は各ツールで実際に作った作例（`tools/thumbs/`）、共有用の画像は `tools/og/`。
- ふたつの言葉：`art/02-kyujudo` と `art/01-itteki` を写して、言葉・紙の色・解像度を URL で渡せるようにしたもの（`tools/futatsu/kyujudo.html`・`itteki.html`、検索除外）。親ページが canvas を写して透かしを入れ、MediaRecorder で MP4／WebM にする。
- デザインQR：`tools/qr/qr.js` に自前の生成器（外部ライブラリなし）。BarcodeDetector で、点の形・角の目・真ん中の絵・カードの全組み合わせが読めることを確認済み。中身が長い（型番13以上）ときは、丸・ひし形の点を自動で「つながる角丸」にする。
- 年賀状とカレンダー：祝日は `tools/nenga/holidays.js` で計算（振替休日・国民の休日を含む）。
- 見本写真（`tools/samples/`）は `python3 scripts/tool_samples.py` で計算して描いたもの（実在の写真ではない）。
- ビルド用スクリプトは `tools/` から `scripts/` に移した（`/tools/` をツール集に使うため）。
- まだどこからもリンクしていない（直接URLで開ける状態）。各ページの構造化データ（WebApplication）・OGP は `scripts/seo.py` で入れてある。sitemap と llms.txt には、`scripts/seo.py` の `TOOLS_LISTED = True` にしてから実行すると載る。入口ができたら、`content.js` のフッター LINKS にも足す。

## v9（2026-11-25 追加：LPの申し込み・相談をフォーム送信に）
- web.html／student.html／ai.html の申し込み・相談は、メールの下書き（mailto）ではなくフォームから直接送る（`form.js`）。
- 送信は FormSubmit（formsubmit.co、無料・サーバ不要）経由で **itwoshiyou+thebonjin@gmail.com** に届く。Gmail で「宛先: itwoshiyou+thebonjin@gmail.com」のフィルタを作れば振り分けられる。
- 届くメール：件名は「【学割申込】〇〇 さま｜THE BONJIN」のように種別と名前入り。本文は「項目｜内容」の表（種別・入力内容・送信日時・送信元ページ）。返信すると応募者のメールアドレス宛てになる。
- **最初の1回だけ**：初めて送信すると FormSubmit から確認メールが届くので、中の「Activate」を押す。押すまでは応募が届かない。
- フォームの項目は HTML の `name`（日本語）がそのままメールの表の見出しになる。送信に失敗したときは、同じ内容を入れたメールの下書きリンクを出す。

## v8（2026-11-25 追加：AI業務改善支援のLP）
- `ai.html`（/ai）＋ `ai.js`：宮崎の中小企業向け、学生チームと進めるAI業務改善。中心メッセージ「宮崎の学生と進める、AI業務改善。」
  こんな声 → 相談例4つ（＋架空データの見本）→ 進め方3段階 → 学生チームと地域（企業／学生の双方の価値、他の頼み方との比較）→ 料金（提案段階と明記）→ 費用対効果の試算 → 情報の扱い → 質問 → 相談メールの下書きフォーム。
- 料金（0円／33,000円／月額44,000円）は提案額。正式条件は個別確認と明記。導入実績・効果は載せない。
- 相談フォームは v9 で直接送信に変更（機密・個人情報は書かないよう注記）。
- 未対応：トップ（content.js の services）からの導線はまだ無い。

## v7（2026-11-25 追加：学生・新社会人向けLP）
- `student.html`（/student）：学割 名刺＋ホームページ 税込4,980円ポッキリ（名刺100枚の印刷代込み、独自ドメインなし）・修正2回まで。
  「名刺だけ」と「名刺＋ホームページ」の比較 → 学生のうちに持つ3つの理由 → 効く場面 → 学割プラン → 見本 → 質問 → 申し込み。
- LP2枚（web.html／student.html）は、スクロールで文字が浮かび上がる：見出しは一文字ずつ、リストは一行ずつ、価格は数え上がる（lp.js。動きを減らす設定では止まる）。
- 価格：一般（web.html の名刺×ホームページ）は税込7,500円、学割は税込4,980円。どちらも名刺100枚の印刷代込み・修正2回まで・独自ドメインなし。トップページには料金を載せない。
- 入口：web.html の最初の画面と「ふたつの頼み方」の下、トップの事業カード02の「学生はこちら（学割） →」。

## v6（2026-11-25 追加：ホームページ・名刺のLP）
- `web.html`（/web）：事業02「名刺×ホームページ」の専用ランディングページ（ホームページ単体は中小企業などに限り応相談。トップの事業01は「応相談」）。
  こんなときに → 内容と価格 → 名刺→QR→スマホページの見本 → 実績 → 進め方 → よくある質問 → メール相談。
- 料金は載せない。問い合わせはメールのみ（`lp.js` が件名と本文のひな形を mailto に入れる）。
- トップの事業カード02に「専用ページを見る →」を追加（`content.js` の `lp`）。

## v5（2026-11-25 リデザイン：宮崎・セピア・シンプル）
- **方針**: 宮崎を主体に、セピアを基調とした、シンプルな紙面へ。参考は地方企業サイトの文法（大きなヒーロー、明朝の見出し、欧文の小ラベル、広い余白）。
- **色**: 紙 #F3ECDF ／ 墨茶 #3A2E24 ／ セピア #8C5E3C。橙（#FF4F00）は廃止。
- **書体**: 見出し Shippori Mincho ／ 本文 Zen Kaku Gothic New ／ 欧文ラベル Cormorant Garamond。
- **トップの構成**: ヒーロー「宮崎から、つくる。」→ About（宮崎で）→ Business（6つの事業）→ Message（凡人が、作り続ける。）→ Members → Works → Overview（団体概要）→ Contact。文言は `content.js` の hero / intro / message / company。
- **背景＝九十度（復活）**: `art/02-kyujudo/index.html?bg=1&tone=sepia` を全画面の背景に戻した。スクロールで墨が回る。真横の読みを「途中」から **THE Bonjin** に変更（横長画面は THE／Bonjin の2行、縦長画面は THE／BON／JIN の3行。縦長では凡と人の間隔を詰めて、横の読みに欠けが出ないようにした）。オレンジの一滴は Bonjin の i の点に落ちる。`tone=sepia` で紙・墨・一滴をセピア系に。
- **外したもの**: 作品ステージ（足跡・一滴）、マーキー、⌘Kパレット、反転カーソル、フィルムグレイン、隅の動画ロゴ、GSAP。作品は `art/` に残し、フッターのLINKSからリンク。
- 背景の九十度はアプリページ・メンバーページにも入れた（共通処理は `bg.js`：動画への差し替えとスクロール連動）。
- 事業カードは1行に収める（名前・一言は改行なし。2列、狭い画面では1列で文字を縮める）。
- 文字量を削減：事業はタイル（番号・名前・1行）で、詳細は「くわしく」で開く。目録は名前と状態だけ。
- アプリページ・メンバーページも同じ配色・書体にそろえた。

## v4（2026-11-24 追加）
- **仕事（#services, FIG_001）**: 事業6つ（ホームページ制作／名刺×ホームページ同時開発／アプリ・システム開発／アプリ開発／ゲーム開発／Tシャツ事業）を台帳の文法で掲載。各項目に「こんな依頼に」（想定例）と「実績」（実在するものだけ）を分けて表示。データは `content.js` の `services`。
- ヒーローの橙ボタンを「依頼・相談する」（#services）に変更。回る語にホームページ・名刺・Tシャツを追加。ナビ・⌘K パレット・マーキー・meta description に事業を反映。
- 各事業に「できること」を追加（3列: できること／こんな依頼に／実績）。Tシャツ事業の説明を拡充（オリジナルTシャツ販売＋団体・イベントのおそろいTシャツ制作）。
- OGP／Twitter カードを全ページに、index に JSON-LD（Organization + 提供サービス）を追加。サブページのナビと apps.html 末尾、奥付の LINKS に「仕事」への導線。奥付の書体表記を実態（Zen Kaku Gothic New）に修正。
- 料金は載せない方針。問い合わせ窓口はメール（itwoshiyou@gmail.com）のみ。
- 未確定: Tシャツの販売開始時期・販売場所。

## ファイル
- `index.html` — 骨格
- `style.css` — Zapier DESIGN.md のトークン（canvas #FFFEFB / ink #201515 / primary #FF4F00 / 角丸12px）を土台に、../research/STEAL-LIST.md の文法で組んだもの
- `content.js` — **文言は全部ここ**。尾薗の原稿が来たら、このファイルの文字列を差し替えるだけでよい
- `main.js` — 描画と仕掛け（カウントダウン、名簿の開閉、伊藤しょうの長押し、⌘Kパレット、differenceカーソル、GSAPの見出し出現）
- `vercel.json` — Vercel用設定

## デプロイ（Vercel）
1. このフォルダをリポジトリに push（例: itoshiyou/thebonjin の新ブランチ、または新規リポジトリ）
2. Vercel で Import → Framework Preset は「Other」→ Root Directory にこのフォルダを指定
3. Build Command / Output Directory は空（静的配信）

## 仕掛け一覧（出典は ../research/STEAL-LIST.md）
- 状態帯＋開催カウントダウン（MOT式、実データ）
- 巨大タイポ「凡人」＋1語入れ替わる文（Warren & Mahoney式）
- 数字の帯：11.17 / 120 MIN / 4–5 / ¥0（HackMIT式、実データのみ）
- マーキー1本（中身は実データのみ）
- 名簿＝台帳（garden / SHIFTBRAIN / CSS Day式）。行クリックで詳細
- 伊藤しょう：長押し1.2秒で裏プロフィール（Resn式）
- タイムテーブル：制作120分の行だけオレンジのベタ面（Dekmantel式）
- 目録：状態チップ＋1行フックの在庫表（上海アリス式）
- マニフェストだけ ink の反転面（幕間）
- 活動ログ（darkroom.engineering式、[REDACTED]入り）
- 奥付フッター（MoMA『アイデア』式）
- ⌘K パレット（paco.me / cmdk式、自作）
- difference 反転カーソル（PCのみ）

## 未確定
- 運営母体の文章は仮文（content.js の about、[仮]→「仮文」タグ表示）。尾薗の原稿待ち
- 「伊藤しょう／しよう」表記は未統一（モックはLINE表記「しょう」）

## v10 — 自分のリポジトリ（ItoShiyou/thebonjin）へ移行・SEO／AIO（2026-11-26）

- 公開先：https://itoshiyou.github.io/thebonjin/ （GitHub Pages、main ブランチのルート）
- メンバー表示：中心メンバー（尾薗・生方）とサブメンバー（梶川・gitpullpull・伊藤しよう）に分けた（content.js の `group`）
- 対応エリアを全国（オンライン）に。旧サイトへのリンクを削除
- SEO／AIO：`python3 scripts/seo.py` で各ページの title・description・canonical・OGP・構造化データ（JSON-LD、FAQ含む）と、`sitemap.xml`・`robots.txt`・`llms.txt` をまとめて書き出す。LPの「よくある質問」を直したら再実行する
- AI向けのプリレンダー：`content.js` を直したら `python3 scripts/prerender.py` も実行する。トップの事業・メンバー・実績・団体概要を HTML にも書き込み、JavaScript を動かさない AI のクローラー（ChatGPT・Claude・Perplexity など）にも読めるようにする（Google Chrome を使う。見た目は main.js が同じ場所を描き直すので変わらない）
- `llms.txt` を手で直したら、`scripts/seo.py` の中の llms.txt の文面も同じにそろえる（seo.py を実行するとその文面で上書きされるため）
- 独自ドメイン（例：thebonjin.com）に移るときは、`scripts/seo.py` の `BASE` を変えて再実行し、`CNAME` を置く
