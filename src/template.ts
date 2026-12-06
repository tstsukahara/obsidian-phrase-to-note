import { getFrontMatterInfo, moment, parseYaml, stringifyYaml } from 'obsidian';
import { appendUniqueSource } from './utils';

export function renderNote(
  title: string,
  selection: string,
  sourceLink: string,
  template?: string,
): string {
  const now = moment();
  const renderText = (text: string): string => text.replace(
    /\{\{\s*(?:(title|selection)\s*|(date|time)(?:\s*:\s*([^{}\r\n]+?))?\s*)\}\}/g,
    (_match, textVariable, dateVariable, format) => {
      if (textVariable === 'title') return title;
      if (textVariable === 'selection') return selection;
      return now.format(format ?? (dateVariable === 'date' ? 'YYYY-MM-DD' : 'HH:mm'));
    },
  );

  let properties: Record<string, unknown> = {};
  let body = `${selection}\n`;
  if (template !== undefined) {
    const info = getFrontMatterInfo(template);
    if (info.exists) {
      const parsed: unknown = parseYaml(info.frontmatter) ?? {};
      if (!isMapping(parsed)) throw new Error('Template frontmatter must contain a mapping.');
      properties = parsed;
      renderPropertyValues(properties, renderText);
    }
    body = renderText(template.slice(info.exists ? info.contentStart : 0));
  }

  properties.source = appendUniqueSource(properties.source, sourceLink);
  return `---\n${stringifyYaml(properties).trimEnd()}\n---\n\n${body}`;
}

function isMapping(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
}

function renderPropertyValues(
  properties: Record<string, unknown> | unknown[],
  renderText: (text: string) => string,
  visited = new WeakSet<object>(),
): void {
  // Replace variables after parsing so selection text cannot change the YAML structure.
  if (visited.has(properties)) return;
  visited.add(properties);
  for (const [key, value] of Object.entries(properties)) {
    if (typeof value === 'string') Reflect.set(properties, key, renderText(value));
    else if (isMapping(value) || Array.isArray(value)) renderPropertyValues(value, renderText, visited);
  }
}
