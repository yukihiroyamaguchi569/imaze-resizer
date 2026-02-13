# 画像リサイズ - Favicon / Apple Touch Icon 作成

ブラウザ上で画像をリサイズし、Favicon（.ico）・Apple Touch Icon・各種サイズの PNG/ICO を生成する Web アプリです。ビルド不要でそのまま開いて使えます。

## 機能

- **ドラッグ＆ドロップ** … 画像をドロップゾーンにドロップするか、クリックしてファイルを選択
- **プリセット** … よく使うサイズをワンクリックで生成
  - Favicon（16×16 + 32×32 の ICO）
  - 16×16 / 32×32 / 48×48 / 128×128
  - Apple Touch 180×180 / 152×152 / 192×192 / 512×512
- **任意サイズ** … 幅・高さを 1〜2048px で指定してリサイズ
- **出力形式** … PNG または ICO（Favicon は常に ICO）
- **一括ダウンロード** … 生成した画像をまとめてダウンロード

## 使い方

1. `index.html` をブラウザで開く（またはローカルサーバーで配信）
2. 画像をドロップするか、クリックして画像ファイルを選択
3. プリセットボタンまたは「任意サイズ」でリサイズを実行
4. 生成された画像を個別にダウンロードするか、「すべてダウンロード」で一括取得

## 技術スタック

- フロントのみ（HTML / CSS / JavaScript）
- Canvas API でリサイズ、`ico-builder.js` で ICO バイナリを生成
- 外部ライブラリなし

## ファイル構成

```
image-resizer/
├── index.html      # メインの HTML
├── css/
│   └── style.css   # スタイル
├── js/
│   ├── app.js      # アプリ本体（ドロップ、プリセット、リサイズ、ダウンロード）
│   └── ico-builder.js  # PNG Blob から ICO を生成
├── img/            # アイコン等（アプリ用）
└── README.md
```

## ローカルで開く

```bash
# そのまま開く
open index.html

# または簡易サーバー（例: Python）
python3 -m http.server 8000
# http://localhost:8000 でアクセス
```

## GitHub Pages で公開する

1. **リポジトリを作成してコードをプッシュ**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/<ユーザー名>/<リポジトリ名>.git
   git push -u origin main
   ```

2. **GitHub で Pages を有効化**
   - リポジトリの **Settings** → **Pages**
   - **Source** で **Deploy from a branch** を選択
   - **Branch** で `main`、フォルダで **/ (root)** を選び **Save**

3. **公開完了**
   - 数分待つと `https://<ユーザー名>.github.io/<リポジトリ名>/` でアクセスできます。

> ビルド不要な静的サイトなので、この手順だけで公開できます。カスタムドメインを使う場合は Settings → Pages の **Custom domain** で設定できます。

## ライセンス

特になし（利用・改変は自由です）。
