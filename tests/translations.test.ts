// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { UI_TRANSLATIONS } from '../data/translations';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      keys.push(...flattenKeys(value as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

function collectSourceFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (
      entry.name === 'node_modules' ||
      entry.name === 'dist' ||
      entry.name === '.git' ||
      entry.name === 'tests'
    ) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectSourceFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      files.push(full);
    }
  }
  return files;
}

describe('UI_TRANSLATIONS parity and usage', () => {
  const enKeys = flattenKeys(UI_TRANSLATIONS.en as Record<string, unknown>);
  const deKeys = flattenKeys(UI_TRANSLATIONS.de as Record<string, unknown>);

  it('keeps identical key sets for English and German', () => {
    expect(deKeys).toEqual(enKeys);
  });

  it('has non-empty string values for every key in EN and DE', () => {
    const getValue = (lang: 'en' | 'de', dotPath: string): unknown => {
      return dotPath.split('.').reduce<unknown>((acc, part) => {
        if (acc && typeof acc === 'object') {
          return (acc as Record<string, unknown>)[part];
        }
        return undefined;
      }, UI_TRANSLATIONS[lang]);
    };

    for (const key of enKeys) {
      const enVal = getValue('en', key);
      const deVal = getValue('de', key);
      expect(typeof enVal, `EN value for ${key}`).toBe('string');
      expect((enVal as string).trim().length, `EN non-empty for ${key}`).toBeGreaterThan(0);
      expect(typeof deVal, `DE value for ${key}`).toBe('string');
      expect((deVal as string).trim().length, `DE non-empty for ${key}`).toBeGreaterThan(0);
    }
  });

  it('defines every static t(...) key referenced in source files', () => {
    const rootDir = path.resolve(__dirname, '..');
    const files = collectSourceFiles(rootDir);
    const keySet = new Set(enKeys);
    const missing: string[] = [];
    const callPattern = /\bt\(\s*['"]([a-zA-Z0-9_.-]+)['"]\s*\)/g;

    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      for (const match of content.matchAll(callPattern)) {
        const key = match[1];
        if (key && !keySet.has(key)) {
          missing.push(`${path.relative(rootDir, file)}: ${key}`);
        }
      }
    }

    expect(missing).toEqual([]);
  });
});
