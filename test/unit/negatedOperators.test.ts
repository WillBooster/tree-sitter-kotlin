import path from 'node:path';

import { Language, Parser } from '@willbooster/web-tree-sitter';
import { expect, test } from 'vitest';

test('covers the exclamation mark of `!in` and `!is` where a statement may end', async () => {
  await Parser.init();
  const parser = new Parser();
  try {
    parser.setLanguage(await Language.load(path.join(import.meta.dirname, '../../tree-sitter-kotlin.wasm')));
    const tree = parser.parse('fun f() { a !in b; c !is D; when (e) { f -> g !in h !i -> j } }')!;
    expect(tree.rootNode.hasError).toBe(false);
    expect(tree.rootNode.descendantsOfType(['!in', '!is', '!']).map((node) => node.text)).toEqual([
      '!in',
      '!is',
      '!in',
      '!',
    ]);
    tree.delete();
  } finally {
    parser.delete();
  }
});
