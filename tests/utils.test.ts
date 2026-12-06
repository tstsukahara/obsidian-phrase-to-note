import { describe, expect, it } from 'vitest';
import { appendUniqueSource, escapeWikiLinkText, getUiLanguage, hasInvalidTitle, normalizeFolderPath, yamlString } from '../src/utils';

describe('language selection', () => {
  it('uses Japanese for Japanese Obsidian locales and English otherwise', () => {
    expect(getUiLanguage('ja')).toBe('ja');
    expect(getUiLanguage('ja-JP')).toBe('ja');
    expect(getUiLanguage('en')).toBe('en');
  });
});

describe('title validation', () => {
  it('rejects empty titles and characters unsafe for Obsidian filenames', () => {
    expect(hasInvalidTitle('  ')).toBe(true);
    expect(hasInvalidTitle('A/B')).toBe(true);
    expect(hasInvalidTitle('A?B')).toBe(true);
    expect(hasInvalidTitle('title.')).toBe(true);
    expect(hasInvalidTitle('CON')).toBe(true);
  });

  it('allows ordinary Japanese and English titles', () => {
    expect(hasInvalidTitle('Phrase to Note')).toBe(false);
    expect(hasInvalidTitle('言葉からノート')).toBe(false);
  });

  it('normalizes vault-relative folders and rejects parent traversal', () => {
    expect(normalizeFolderPath(' Notes\\Phrases/ ')).toBe('Notes/Phrases');
    expect(normalizeFolderPath('')).toBe('');
    expect(() => normalizeFolderPath('../Outside')).toThrow();
  });
});

describe('link and frontmatter helpers', () => {
  it('escapes wiki-link display text', () => {
    expect(escapeWikiLinkText('a|b]c')).toBe('a\\|b\\]c');
  });

  it('quotes links safely for YAML', () => {
    expect(yamlString('[[Folder/Source]]')).toBe('"[[Folder/Source]]"');
  });

  it('appends source links without duplicates and preserves existing values', () => {
    expect(appendUniqueSource(undefined, '[[Source]]')).toBe('[[Source]]');
    expect(appendUniqueSource('[[Old]]', '[[Source]]')).toEqual(['[[Old]]', '[[Source]]']);
    expect(appendUniqueSource(['[[Old]]', '[[Source]]'], '[[Source]]')).toEqual(['[[Old]]', '[[Source]]']);
    expect(appendUniqueSource(['[[Old]]', 42], '[[Source]]')).toEqual(['[[Old]]', 42, '[[Source]]']);
  });
});
