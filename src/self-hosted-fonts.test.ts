import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const srcDir = fileURLToPath(new URL('./', import.meta.url));

/* Inter and JetBrains Mono used to come from a Google Fonts stylesheet
   @import plus two preconnect hints. Every page load then had the visitor's
   browser call fonts.googleapis.com and fonts.gstatic.com, handing Google
   their IP, User-Agent and Referer with no consent asked — the same leak the
   Umami middleware was removed for. The families are now loaded through
   next/font/google in src/app/layout.tsx, which fetches them at build time and
   serves them from the app's own origin.

   This fails if anything that can reach a browser points back at those hosts.
   Test files are skipped: they never ship, and this one has to name them. */
const GOOGLE_FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

function shippedSources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return shippedSources(path);
    const isSource = /\.(tsx?|jsx?|mjs|css)$/.test(entry.name);
    return isSource && !entry.name.includes('.test.') ? [path] : [];
  });
}

describe('fonts', () => {
  it('are never fetched from Google by the visitor', () => {
    const offenders = shippedSources(srcDir)
      .filter(file => GOOGLE_FONT_HOSTS.some(host => readFileSync(file, 'utf8').includes(host)))
      .map(file => relative(srcDir, file));
    expect(offenders).toEqual([]);
  });
});
