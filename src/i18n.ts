import { getLanguage } from 'obsidian';
import { getUiLanguage } from './utils';

const messages = {
  en: {
    command: 'Create note from selection',
    settingHeading: 'Phrase to Note',
    folderName: 'New note folder',
    folderDescription: 'Vault-relative folder. Leave empty to create notes in the vault root.',
    folderPlaceholder: 'e.g. Notes/Phrases',
    dialogTitle: 'Create note from selection',
    titleLabel: 'Note title',
    titleDescription: 'Review or edit the title before creating the note.',
    create: 'Create note',
    cancel: 'Cancel',
    invalidTitle: 'The title is empty or contains characters that cannot be used in a file name. Remove them to continue.',
    noSelection: 'Select some text in an editor before running this command.',
    sourceChanged: 'The selected text changed while the dialog was open. Run the command again.',
    cannotCreate: 'Could not create the note. Check the title and destination folder.',
    cannotUpdateSource: 'The note was created, but its source link could not be added.',
  },
  ja: {
    command: '選択範囲からノートを作成',
    settingHeading: 'Phrase to Note',
    folderName: '新規ノートの保存先',
    folderDescription: 'Vaultからの相対フォルダーです。空欄の場合はVault直下に作成します。',
    folderPlaceholder: '例: Notes/Phrases',
    dialogTitle: '選択範囲からノートを作成',
    titleLabel: 'ノートのタイトル',
    titleDescription: '作成前にタイトルを確認・編集できます。',
    create: 'ノートを作成',
    cancel: 'キャンセル',
    invalidTitle: 'タイトルが空か、ファイル名に使えない文字が含まれています。文字を修正してください。',
    noSelection: 'コマンドを実行する前に、編集画面で文字列を選択してください。',
    sourceChanged: 'ダイアログを開いている間に選択範囲が変更されました。コマンドを再実行してください。',
    cannotCreate: 'ノートを作成できませんでした。タイトルと保存先を確認してください。',
    cannotUpdateSource: 'ノートは作成されましたが、元ノートへのリンクを追加できませんでした。',
  },
} as const;

export type MessageKey = keyof typeof messages.en;

export function t(key: MessageKey): string {
  return messages[getUiLanguage(getLanguage())][key];
}
