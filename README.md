# Phrase to Note

Create a note from text selected in an Obsidian editor. The selected text becomes a link to the new note, and the new note records its source in the `source` property.

## Use

1. Select text in an editor.
2. Run **Create note from selection** from the Command palette.
3. Review or edit the title, then create the note.

The selected text is replaced with a link to the note. If a note with that title already exists, the plugin links to it and adds the source link to its `source` property. Set **New note folder** in the plugin settings to choose a vault-relative destination. Leave it empty to use the vault root.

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

## Release

Update the version in `manifest.json`, `package.json`, and `package-lock.json` to the same `x.y.z` value. Include the matching `phrase-to-note-x.y.z.zip` in the pull request. Push a Git tag with that exact value (for example, `0.1.0`). The release workflow builds the plugin, runs the tests, checks that the tag and package versions match, and attaches `main.js`, `manifest.json`, and the versioned ZIP to a GitHub release.

---

# Phrase to Note（日本語）

Obsidianの編集画面で選択した文字列からノートを作成します。選択箇所は新しいノートへのリンクに置き換わり、新規ノートの `source` プロパティに元ノートへのリンクを記録します。

## 使い方

1. 編集画面で文字列を選択します。
2. コマンドパレットから「選択範囲からノートを作成」を実行します。
3. タイトルを確認・編集して、ノートを作成します。

選択箇所は新しいノートへのリンクに置き換わります。同じタイトルのノートがある場合は、そのノートへのリンクを作り、`source` プロパティに元ノートへのリンクを追加します。保存先はプラグイン設定の「新規ノートの保存先」で指定します。Vaultからの相対パスを入力してください。空欄の場合はVault直下に作成します。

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

## リリース

`manifest.json`、`package.json`、`package-lock.json` のバージョンを同じ `x.y.z` に更新し、PRに一致する名前の `phrase-to-note-x.y.z.zip` を含めます。そのバージョンと同じ名前のGitタグ（例: `0.1.0`）をpushすると、リリース用ワークフローがビルドとテストを実行し、タグと各ファイルのバージョンを確認してから、`main.js`、`manifest.json`、バージョン付きZIPをGitHub Releaseに添付します。
