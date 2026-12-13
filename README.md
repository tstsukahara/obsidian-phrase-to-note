# Phrase to Note

Create a note from text selected in an Obsidian editor. The selected text becomes a link to the new note, and the new note records its source in the `source` property.

![Select a phrase, create a linked note, and check its source link.](images/phrase-to-note-demo.gif)

## Use

1. Select text in an editor.
2. Run **Create note from selection** from the Command palette.
3. Review or edit the title, then create the note.

The selected text is replaced with a link to the note. If a note with that title already exists, the plugin links to it and adds the source link to its `source` property. Set **New note folder** in the plugin settings to choose a vault-relative destination. Leave it empty to use the vault root.

### Templates

Under **Phrase to Note → New note template**, choose a Markdown note from the vault. New notes use its properties and body, with the link to the original note added to the `source` property. If no template is selected, the body contains the selected text.

Use `{{title}}` for the confirmed title and `{{selection}}` for the original selected text. You can also use `{{date}}`, `{{time}}`, and formats such as `{{date:YYYY-MM-DD}}`. Put variables in quotes when using them in a property value, for example `created: "{{date}}"`.

## Install

After the plugin is listed in the Obsidian Community directory, install **Phrase to Note** from **Settings → Community plugins → Browse**.

For manual installation, build the plugin and copy `main.js` and `manifest.json` into `<vault>/.obsidian/plugins/phrase-to-note/`. Then enable it under **Settings → Community plugins**.

## Build and test

Requires Node.js and npm.

```sh
npm ci
npm test
npm run build
```

The build creates `main.js` in the repository root.

Requires Obsidian 1.8.7 or later. Released under the [MIT License](LICENSE).

## Release

Keep the version in `manifest.json`, `package.json`, and `package-lock.json` in sync. Update `versions.json` when the minimum Obsidian version changes. Build the plugin and include `main.js` and `manifest.json` in a fresh `phrase-to-note-x.y.z.zip` for the pull request. After merging to `main`, push a tag with the exact version (for example, `0.1.0`). The workflow rebuilds the plugin, runs the tests, checks that the ZIP matches the build, and attaches both files and the ZIP to the GitHub release.

---

# Phrase to Note（日本語）

Obsidianの編集画面で選択した文字列からノートを作成します。選択箇所は新しいノートへのリンクに置き換わり、新規ノートの `source` プロパティに元ノートへのリンクを記録します。

## 使い方

1. 編集画面で文字列を選択します。
2. コマンドパレットから「選択範囲からノートを作成」を実行します。
3. タイトルを確認・編集して、ノートを作成します。

選択箇所は新しいノートへのリンクに置き換わります。同じタイトルのノートがある場合は、そのノートへのリンクを作り、`source` プロパティに元ノートへのリンクを追加します。保存先はプラグイン設定の「新規ノートの保存先」で指定します。Vaultからの相対パスを入力してください。空欄の場合はVault直下に作成します。

### テンプレート

プラグイン設定の「新規ノートのテンプレート」で、Vault内のMarkdownノートを選びます。新規ノートにテンプレートのプロパティと本文を使い、`source` プロパティに元ノートへのリンクを追加します。テンプレートが未設定の場合は、選択文字列が本文になります。

`{{title}}` は確定したタイトルに、`{{selection}}` は元の選択文字列に置き換わります。`{{date}}` と `{{time}}` も使えます。`{{date:YYYY-MM-DD}}` のように書式を指定できます。プロパティの値に変数を使うときは、`created: "{{date}}"` のように引用符で囲みます。

## インストール

Obsidian Community Directoryに登録された後は、「設定 → コミュニティプラグイン → 閲覧」からPhrase to Noteをインストールできます。

手動でインストールする場合は、プラグインをビルドし、`main.js` と `manifest.json` を `<vault>/.obsidian/plugins/phrase-to-note/` にコピーします。その後、「設定 → コミュニティプラグイン」で有効にします。

## ビルドとテスト

Node.jsとnpmが必要です。

```sh
npm ci
npm test
npm run build
```

ビルドすると、リポジトリのルートに `main.js` が生成されます。

Obsidian 1.8.7以降に対応しています。ライセンスは[MIT](LICENSE)です。

## リリース

`manifest.json`、`package.json`、`package-lock.json` のバージョンをそろえます。Obsidianの最低対応バージョンを変更した場合は、`versions.json` も更新します。ビルド後、`main.js` と `manifest.json` を新しい `phrase-to-note-x.y.z.zip` に入れ、PRに含めます。`main` へのマージ後に、バージョンと同じ名前のタグ（例 `0.1.0`）をpushしてください。ワークフローがビルドとテストを実行し、ZIPとビルド結果の一致を確認してから、両ファイルとZIPをGitHub Releaseに添付します。
