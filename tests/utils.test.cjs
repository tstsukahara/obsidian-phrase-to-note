const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = readFileSync(filename, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });
  module._compile(outputText, filename);
};

const {
  appendUniqueSource,
  escapeWikiLinkText,
  getUiLanguage,
  hasInvalidTitle,
  normalizeFolderPath,
  yamlString,
} = require('../src/utils.ts');

test('selects Japanese for Japanese locales and English otherwise', () => {
  assert.equal(getUiLanguage('ja'), 'ja');
  assert.equal(getUiLanguage('ja-JP'), 'ja');
  assert.equal(getUiLanguage('en'), 'en');
});

test('rejects empty titles and unsafe filename characters', () => {
  for (const title of ['  ', 'A/B', 'A?B', 'title.', 'CON']) {
    assert.equal(hasInvalidTitle(title), true, `expected ${JSON.stringify(title)} to be invalid`);
  }
});

test('allows ordinary Japanese and English titles', () => {
  assert.equal(hasInvalidTitle('Phrase to Note'), false);
  assert.equal(hasInvalidTitle('言葉からノート'), false);
});

test('normalizes vault-relative folders and rejects parent traversal', () => {
  assert.equal(normalizeFolderPath(' Notes\\Phrases/ '), 'Notes/Phrases');
  assert.equal(normalizeFolderPath(''), '');
  assert.throws(() => normalizeFolderPath('../Outside'));
});

test('escapes wiki-link display text', () => {
  assert.equal(escapeWikiLinkText('a|b]c'), 'a\\|b\\]c');
});

test('quotes links safely for YAML', () => {
  assert.equal(yamlString('[[Folder/Source]]'), '"[[Folder/Source]]"');
});

test('appends source links without duplicates and preserves existing values', () => {
  assert.equal(appendUniqueSource(undefined, '[[Source]]'), '[[Source]]');
  assert.deepEqual(appendUniqueSource('[[Old]]', '[[Source]]'), ['[[Old]]', '[[Source]]']);
  assert.deepEqual(appendUniqueSource(['[[Old]]', '[[Source]]'], '[[Source]]'), ['[[Old]]', '[[Source]]']);
  assert.deepEqual(appendUniqueSource(['[[Old]]', 42], '[[Source]]'), ['[[Old]]', 42, '[[Source]]']);
});
