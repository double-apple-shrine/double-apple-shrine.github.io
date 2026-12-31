# おみくじのXカード

GitHub Pages は `s/{札番号}/` の静的HTMLと画像をそのまま配信します。凶を結んだ小吉には `-tied` が付きます。リンクからは神社のトップへ移動します。投稿者の日付、抽選の種、保存データは共有しません。

札の内容、描画、URLを変更したら、リポジトリのルートで次を実行し、生成した `s/` も一緒にコミットしてください。生成時だけ Node.js 22.18 以降、Playwright、Chromium、日本語明朝フォント（Noto Serif CJK JP）を使います。

```sh
node tools/generate-share.mjs
node tools/render-share.mjs
```

インストール済みのChromiumを使う場合は、2つめのコマンドで `CHROMIUM=/usr/bin/chromium` など実行ファイルの場所を指定できます。Xのプレビューはキャッシュされ、同じURLの画像がすぐに更新されないことがあります。
