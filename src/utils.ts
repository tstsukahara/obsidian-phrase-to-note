const INVALID_FILENAME_CHARACTERS = /[\\/:*?"<>|#^\[\]\u0000-\u001f]/;

export function getUiLanguage(language: string): 'ja' | 'en' {
  return language.toLowerCase().startsWith('ja') ? 'ja' : 'en';
}

export function hasInvalidTitle(title: string): boolean {
  const trimmedTitle = title.trim();
  const windowsReservedName = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i;
  return trimmedTitle.length === 0
    || trimmedTitle === '.'
    || trimmedTitle === '..'
    || /[. ]$/.test(title)
    || windowsReservedName.test(title)
    || INVALID_FILENAME_CHARACTERS.test(title);
}

export function normalizeFolderPath(folder: string): string {
  const normalized = folder.trim().replace(/\\/g, '/').replace(/\/{2,}/g, '/').replace(/^\/+|\/+$/g, '');
  if (!normalized) return '';
  if (normalized.split('/').some((segment) => segment === '..' || segment === '.')) {
    throw new Error('Folder path must stay inside the vault.');
  }
  return normalized.normalize('NFC');
}

export function escapeWikiLinkText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\|/g, '\\|').replace(/\]/g, '\\]');
}

export function yamlString(value: string): string {
  return JSON.stringify(value);
}

export function appendUniqueSource(current: unknown, sourceLink: string): unknown {
  if (current === undefined || current === null || current === '') return sourceLink;
  if (typeof current === 'string') {
    return current === sourceLink ? current : [current, sourceLink];
  }
  if (Array.isArray(current)) {
    return current.includes(sourceLink) ? current : [...current, sourceLink];
  }
  return [String(current), sourceLink];
}
