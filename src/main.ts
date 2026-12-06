import {
  App,
  ButtonComponent,
  Editor,
  EditorPosition,
  FileSystemAdapter,
  FuzzySuggestModal,
  MarkdownView,
  Modal,
  Notice,
  Platform,
  Plugin,
  PluginSettingTab,
  Setting,
  SettingDefinitionRender,
  TAbstractFile,
  TFile,
  TFolder,
  normalizePath,
} from 'obsidian';
import { t } from './i18n';
import { renderNote } from './template';
import { appendUniqueSource, hasInvalidTitle, isPlainRecord, normalizeFolderPath } from './utils';

interface PhraseToNoteSettings {
  folder: string;
  templatePath: string;
}

type FileWatcherAdapter = FileSystemAdapter & { onFileChange?: (path: string) => void };
type PhraseSettingDefinition = Omit<SettingDefinitionRender, 'render'> & { render: (setting: Setting) => void };

const DEFAULT_SETTINGS: PhraseToNoteSettings = {
  folder: '',
  templatePath: '',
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
        const sourceView = view instanceof MarkdownView ? view : this.app.workspace.getActiveViewOfType(MarkdownView);
        if (!sourceView || sourceView.editor !== editor || sourceView.file?.path !== sourceFile.path) {
          new Notice(t('noSelection'));
          return;
        }
        new TitleModal(this.app, selectedText, (title) => this.getDestinationPath(title, sourceFile.path), (title) => {
          void this.createFromSelection(editor, sourceView, sourceFile, from, to, selectedText, title);
        }).open();
      },
    });

    this.addSettingTab(new PhraseToNoteSettingTab(this.app, this));
  }

  async loadSettings(): Promise<void> {
    const stored: unknown = await this.loadData();
    const data = isPlainRecord(stored) ? stored : {};
    this.settings = {
      folder: typeof data.folder === 'string' ? data.folder : DEFAULT_SETTINGS.folder,
      templatePath: typeof data.templatePath === 'string' ? data.templatePath : DEFAULT_SETTINGS.templatePath,
    };
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  private async createFromSelection(
    editor: Editor,
    sourceView: MarkdownView,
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

    const sourceMatches = () => sourceView.leaf.view === sourceView
      && sourceView.file === sourceFile
      && sourceView.editor === editor
      && editor.getRange(from, to) === originalText;

    if (!sourceMatches()) {
      new Notice(t('sourceChanged'));
      return;
    }

    const vault = this.app.vault;
    let target: TFile;
    let created = false;
    try {
      const folder = normalizeFolderPath(this.settings.folder);
      if (folder.split('/').filter(Boolean).some(hasInvalidTitle)) {
        throw new Error('Invalid folder name.');
      }
      const targetPath = normalizePath(`${folder ? `${folder}/` : ''}${title}.md`);
      const targetPathEntry = vault.getAbstractFileByPath(targetPath) ?? await this.findDecomposedEntry(targetPath);
      if (targetPathEntry && !(targetPathEntry instanceof TFile)) {
        throw new Error('A folder already uses the selected note path.');
      }

      const existing = targetPathEntry ?? this.app.metadataCache.getFirstLinkpathDest(title, sourceFile.path);
      if (existing instanceof TFile && existing.extension === 'md') {
        if (existing.path === this.settings.templatePath) {
          new Notice(t('templateIsDestination'), 8000);
          return;
        }
        target = existing;
      } else {
        const sourceLink = this.getSourceLink(sourceFile, targetPath);
        let content: string;
        try {
          const templatePath = this.settings.templatePath;
          const templateFile = templatePath ? vault.getAbstractFileByPath(templatePath) : null;
          if (templatePath && (!(templateFile instanceof TFile) || templateFile.extension !== 'md')) {
            new Notice(t('templateNotFound'), 8000);
            return;
          }
          const template = templateFile instanceof TFile ? await vault.cachedRead(templateFile) : undefined;
          content = renderNote(title, originalText, sourceLink, template);
        } catch (error) {
          console.error('Phrase to Note: could not read or render the template.', error);
          new Notice(t('cannotApplyTemplate'), 8000);
          return;
        }
        if (!sourceMatches()) {
          new Notice(t('sourceChanged'));
          return;
        }
        await this.ensureFolder(folder);
        const file = await vault.create(targetPath, content)
          ?? await this.findDecomposedEntry(targetPath)
          ?? await this.waitForEntry(targetPath);
        if (!(file instanceof TFile)) {
          new Notice(t('cannotFindCreatedNote'), 8000);
          return;
        }
        target = file;
        created = true;
      }
    } catch (error) {
      console.error('Phrase to Note: could not prepare the destination.', error);
      new Notice(t('cannotCreate'));
      return;
    }

    if (!sourceMatches()) {
      new Notice(t('sourceChanged'));
      return;
    }

    let linkSaved = false;
    try {
      const targetLink = this.app.fileManager.generateMarkdownLink(target, sourceFile.path, '', originalText);
      editor.replaceRange(targetLink, from, to);
      const start = editor.posToOffset(from);
      if (editor.getValue().slice(start, start + targetLink.length) !== targetLink) {
        throw new Error('The editor did not apply the replacement.');
      }
      await sourceView.save();
      linkSaved = true;
    } catch (error) {
      console.error('Phrase to Note: could not save the link in the source note.', error);
      new Notice(t('cannotSaveSource'), 8000);
    }

    let sourceUpdateFailed = false;
    if (!created) {
      try {
        const sourceLink = this.getSourceLink(sourceFile, target.path);
        await this.app.fileManager.processFrontMatter(target, (frontmatter: Record<string, unknown>) => {
          frontmatter.source = appendUniqueSource(frontmatter.source, sourceLink);
        });
      } catch (error) {
        sourceUpdateFailed = true;
        console.error('Phrase to Note: could not update the source property.', error);
        new Notice(t('cannotUpdateSource'), 8000);
      }
    }

    // If the user navigated during the write, leave their current tab intact.
    const leaf = sourceView.leaf.view === sourceView && sourceView.file === sourceFile
      ? sourceView.leaf
      : this.app.workspace.getLeaf('tab');
    try {
      await leaf.openFile(target, { active: true });
      this.app.workspace.setActiveLeaf(leaf, { focus: true });
    } catch (error) {
      console.error('Phrase to Note: could not open the destination.', error);
      new Notice(t('cannotOpenNote'), 8000);
      return;
    }
    if (linkSaved && !sourceUpdateFailed) new Notice(t(created ? 'created' : 'linked'));
  }

  private getSourceLink(file: TFile, destinationPath: string): string {
    return `[[${this.app.metadataCache.fileToLinktext(file, destinationPath, true)}]]`;
  }

  private async findDecomposedEntry(path: string): Promise<TAbstractFile | null> {
    if (!Platform.isMacOS || !(this.app.vault.adapter instanceof FileSystemAdapter)) return null;

    const adapter: FileWatcherAdapter = this.app.vault.adapter;
    const nameStart = path.lastIndexOf('/') + 1;
    const rawPath = path.slice(0, nameStart) + path.slice(nameStart).normalize('NFD');
    if (rawPath === path || typeof adapter.onFileChange !== 'function' || !await adapter.exists(rawPath, true)) {
      return null;
    }

    // Some macOS volumes only accept the decomposed spelling after creation.
    // The file watcher maps that disk name to Obsidian's normalized vault path.
    const vaultPrefix = adapter.getBasePath().replace(/\/+$/, '') + '/';
    const absolutePath = adapter.getFullPath(rawPath);
    if (!absolutePath.startsWith(vaultPrefix)) return null;

    adapter.onFileChange(absolutePath.slice(vaultPrefix.length));
    const entry = await this.waitForEntry(path);
    if (!entry) throw new Error('Obsidian could not index the existing decomposed path.');
    return entry;
  }

  private async waitForEntry(path: string): Promise<TAbstractFile | null> {
    const { vault } = this.app;
    const existing = vault.getAbstractFileByPath(path);
    if (existing) return existing;

    return new Promise((resolve) => {
      const finish = (file: TAbstractFile | null) => {
        window.clearTimeout(timeout);
        vault.offref(listener);
        resolve(file);
      };
      const listener = vault.on('create', (file) => {
        if (file.path === path) finish(file);
      });
      const timeout = window.setTimeout(() => finish(null), 5000);
    });
  }

  private getDestinationPath(title: string, sourcePath: string): string {
    try {
      const folder = normalizeFolderPath(this.settings.folder);
      const targetPath = normalizePath(`${folder ? `${folder}/` : ''}${title}.md`);
      const targetAtDestination = this.app.vault.getAbstractFileByPath(targetPath);
      if (targetAtDestination instanceof TFile) return targetAtDestination.path;
      return this.app.metadataCache.getFirstLinkpathDest(title, sourcePath)?.path ?? targetPath;
    } catch {
      const folder = this.settings.folder.trim().replace(/\\/g, '/').replace(/\/{2,}/g, '/').replace(/^\/+|\/+$/g, '');
      return `${folder ? `${folder}/` : ''}${title}.md`;
    }
  }

  private async ensureFolder(path: string): Promise<void> {
    if (!path) return;
    let currentPath = '';
    for (const segment of path.split('/')) {
      currentPath = currentPath ? `${currentPath}/${segment}` : segment;
      const existing = this.app.vault.getAbstractFileByPath(currentPath) ?? await this.findDecomposedEntry(currentPath);
      if (existing instanceof TFolder) continue;
      if (existing) throw new Error('A file already uses the selected folder path.');
      const folder = await this.app.vault.createFolder(currentPath) ?? await this.findDecomposedEntry(currentPath);
      if (!(folder instanceof TFolder)) throw new Error('Obsidian could not index the destination folder.');
    }
  }
}

class TitleModal extends Modal {
  private title = '';
  private warningEl!: HTMLElement;
  private destinationEl!: HTMLElement;
  private createButton!: HTMLButtonElement;

  constructor(
    app: App,
    initialTitle: string,
    private readonly getDestinationPath: (title: string) => string,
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
            this.updateDestination();
          });
        text.inputEl.focus();
        text.inputEl.select();
      });

    this.destinationEl = contentEl.createEl('p', { cls: 'phrase-to-note-destination' });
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
    this.updateDestination();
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

  private updateDestination(): void {
    if (!this.destinationEl) return;
    this.destinationEl.setText(`${t('destinationLabel')}: ${this.getDestinationPath(this.title)}`);
  }
}

class PhraseToNoteSettingTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: PhraseToNotePlugin) {
    super(app, plugin);
  }

  getSettingDefinitions(): PhraseSettingDefinition[] {
    return [
      {
        name: t('folderName'),
        desc: t('folderDescription'),
        render: (setting) => this.renderFolderSetting(setting),
      },
      {
        name: t('templateName'),
        desc: this.plugin.settings.templatePath || t('templateDescription'),
        render: (setting) => this.renderTemplateSetting(setting),
      },
    ];
  }

  // Obsidian versions before 1.13 render these same settings imperatively.
  display(): void {
    this.renderLegacySettings();
  }

  private renderLegacySettings(): void {
    const { containerEl } = this;
    containerEl.empty();
    for (const { name, desc, render } of this.getSettingDefinitions()) {
      const setting = new Setting(containerEl).setName(name).setDesc(desc ?? '');
      render(setting);
    }
  }

  private renderFolderSetting(setting: Setting): void {
    setting
      .addText((text) => {
        text.setPlaceholder(t('folderPlaceholder'))
          .setValue(this.plugin.settings.folder)
          .onChange(async (value) => {
            this.plugin.settings.folder = value;
            await this.plugin.saveSettings();
          });
      });
  }

  private renderTemplateSetting(setting: Setting): void {
    const templatePath = this.plugin.settings.templatePath;
    let clearButton: ButtonComponent | undefined;
    const setTemplate = async (path: string) => {
      this.plugin.settings.templatePath = path;
      await this.plugin.saveSettings();
      setting.setDesc(path || t('templateDescription'));
      clearButton?.setDisabled(!path);
    };
    setting
      .addButton((button) => {
        button.setButtonText(t('chooseTemplate')).onClick(() => {
          new TemplatePicker(this.app, (file) => setTemplate(file.path)).open();
        });
      })
      .addButton((button) => {
        clearButton = button;
        button.setButtonText(t('clearTemplate')).setDisabled(!templatePath).onClick(() => setTemplate(''));
      });
  }
}

class TemplatePicker extends FuzzySuggestModal<TFile> {
  constructor(app: App, private readonly selectTemplate: (file: TFile) => Promise<void>) {
    super(app);
    this.setPlaceholder(t('templatePlaceholder'));
    this.emptyStateText = t('templateNoMatches');
  }

  getItems(): TFile[] {
    return this.app.vault.getMarkdownFiles();
  }

  getItemText(file: TFile): string {
    return file.path;
  }

  onChooseItem(file: TFile): void {
    void this.selectTemplate(file);
  }
}
