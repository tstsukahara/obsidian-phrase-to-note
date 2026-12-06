import {
  App,
  Editor,
  EditorPosition,
  MarkdownView,
  Modal,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TAbstractFile,
  TFile,
  TFolder,
  normalizePath,
} from 'obsidian';
import { t } from './i18n';
import { appendUniqueSource, escapeWikiLinkText, hasInvalidTitle, normalizeFolderPath } from './utils';

interface PhraseToNoteSettings {
  folder: string;
}

const DEFAULT_SETTINGS: PhraseToNoteSettings = {
  folder: '',
};

export default class PhraseToNotePlugin extends Plugin {
  settings: PhraseToNoteSettings = DEFAULT_SETTINGS;

  async onload(): Promise<void> {
    await this.loadSettings();

    this.addCommand({
      id: 'create-note-from-selection',
      name: t('command'),
      editorCallback: (editor, view) => {
        const selectedText = editor.getSelection();
        const sourceFile = view.file;
        if (!sourceFile || selectedText.length === 0) {
          new Notice(t('noSelection'));
          return;
        }

        const from = editor.getCursor('from');
        const to = editor.getCursor('to');
        new TitleModal(this.app, selectedText, (title) => {
          void this.createFromSelection(editor, sourceFile, from, to, selectedText, title);
        }).open();
      },
    });

    this.addSettingTab(new PhraseToNoteSettingTab(this.app, this));
  }

  async loadSettings(): Promise<void> {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private async createFromSelection(
    editor: Editor,
    sourceFile: TFile,
    from: EditorPosition,
    to: EditorPosition,
    originalText: string,
    title: string,
  ): Promise<void> {
    if (hasInvalidTitle(title)) {
      new Notice(t('invalidTitle'));
      return;
    }

    const activeView = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (activeView?.editor !== editor || activeView.file?.path !== sourceFile.path || editor.getRange(from, to) !== originalText) {
      new Notice(t('sourceChanged'));
      return;
    }

    let target: TFile;
    try {
      const folder = normalizeFolderPath(this.settings.folder);
      if (folder.split('/').filter(Boolean).some(hasInvalidTitle)) {
        throw new Error('Invalid folder name.');
      }
      await this.ensureFolder(folder);

      const targetPath = normalizePath(`${folder ? `${folder}/` : ''}${title}.md`);
      const targetPathEntry: TAbstractFile | null = this.app.vault.getAbstractFileByPath(targetPath);
      if (targetPathEntry && !(targetPathEntry instanceof TFile)) {
        throw new Error('A folder already uses the selected note path.');
      }

      target = targetPathEntry instanceof TFile
        ? targetPathEntry
        : this.app.metadataCache.getFirstLinkpathDest(title, sourceFile.path)
          ?? await this.app.vault.create(targetPath, `${originalText}\n`);
    } catch {
      new Notice(t('cannotCreate'));
      return;
    }

    const sourceLink = `[[${sourceFile.path.replace(/\.md$/i, '')}]]`;
    try {
      await this.app.fileManager.processFrontMatter(target, (frontmatter) => {
        frontmatter.source = appendUniqueSource(frontmatter.source, sourceLink);
      });
    } catch {
      new Notice(t('cannotUpdateSource'));
      return;
    }

    const targetLink = target.path.replace(/\.md$/i, '');
    const displayText = escapeWikiLinkText(originalText);
    editor.setSelection(from, to);
    editor.replaceSelection(`[[${targetLink}|${displayText}]]`);
    new Notice(t('create'));
  }

  private async ensureFolder(path: string): Promise<void> {
    if (!path) return;
    let currentPath = '';
    for (const segment of path.split('/')) {
      currentPath = currentPath ? `${currentPath}/${segment}` : segment;
      const existing = this.app.vault.getAbstractFileByPath(currentPath);
      if (existing instanceof TFolder) continue;
      if (existing) throw new Error('A file already uses the selected folder path.');
      await this.app.vault.createFolder(currentPath);
    }
  }
}

class TitleModal extends Modal {
  private title = '';
  private warningEl!: HTMLElement;
  private createButton!: HTMLButtonElement;

  constructor(
    app: App,
    initialTitle: string,
    private readonly onCreate: (title: string) => void,
  ) {
    super(app);
    this.title = initialTitle;
  }

  onOpen(): void {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.createEl('h2', { text: t('dialogTitle') });
    contentEl.createEl('p', { text: t('titleDescription') });

    new Setting(contentEl)
      .setName(t('titleLabel'))
      .addText((text) => {
        text.setValue(this.title)
          .onChange((value) => {
            this.title = value;
            this.updateValidation();
          });
        text.inputEl.focus();
        text.inputEl.select();
      });

    this.warningEl = contentEl.createEl('p', { cls: 'mod-warning', text: t('invalidTitle') });
    const buttons = contentEl.createDiv({ cls: 'modal-button-container' });
    buttons.createEl('button', { text: t('cancel') }).addEventListener('click', () => this.close());
    this.createButton = buttons.createEl('button', { cls: 'mod-cta', text: t('create') });
    this.createButton.addEventListener('click', () => {
      if (hasInvalidTitle(this.title)) return;
      const title = this.title;
      this.close();
      this.onCreate(title);
    });
    this.updateValidation();
  }

  onClose(): void {
    this.contentEl.empty();
  }

  private updateValidation(): void {
    const invalid = hasInvalidTitle(this.title);
    if (this.warningEl) {
      this.warningEl.style.display = invalid ? '' : 'none';
      this.warningEl.setAttribute('aria-hidden', String(!invalid));
    }
    if (this.createButton) this.createButton.disabled = invalid;
  }
}

class PhraseToNoteSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: PhraseToNotePlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl('h2', { text: t('settingHeading') });

    new Setting(containerEl)
      .setName(t('folderName'))
      .setDesc(t('folderDescription'))
      .addText((text) => {
        text.setPlaceholder(t('folderPlaceholder'))
          .setValue(this.plugin.settings.folder)
          .onChange(async (value) => {
            this.plugin.settings.folder = value;
            await this.plugin.saveSettings();
          });
      });
  }
}
