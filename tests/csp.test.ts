import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('..', import.meta.url));

describe('Content-Security-Policy', () => {
  it('allows exactly the inline scripts present in index.html', () => {
    // Vercel builds from the repository copy, which uses LF (see .gitattributes); a
    // Windows checkout may have CRLF, so normalize before hashing.
    const html = readFileSync(resolve(root, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
    const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
    const expected = inlineScripts.map((s) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`);

    const vercel = JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf8')) as {
      headers: { headers: { key: string; value: string }[] }[];
    };
    const csp = vercel.headers
      .flatMap((h) => h.headers)
      .find((h) => h.key === 'Content-Security-Policy')?.value;
    const scriptSrc = csp?.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src')) ?? '';
    const allowedHashes = scriptSrc.split(/\s+/).filter((token) => token.startsWith("'sha256-"));

    // If this fails, an inline script in index.html changed: update the hash in vercel.json.
    expect(allowedHashes.sort()).toEqual(expected.sort());
  });
});
