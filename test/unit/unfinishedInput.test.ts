import path from 'node:path';

import { Language, Parser } from '@willbooster/web-tree-sitter';
import { expect, test } from 'vitest';

const wasmPath = path.join(import.meta.dirname, '../../tree-sitter-kotlin.wasm');

const cases = [
  [
    'fun foo() =',
    '(source_file (function_declaration name: (identifier) (function_value_parameters) (function_body (MISSING identifier))))',
  ],
  ['x =', '(source_file (assignment left: (identifier) right: (MISSING identifier)))'],
  ['val x =', '(source_file (property_declaration (variable_declaration (identifier)) (MISSING identifier)))'],
  ['foo(', '(source_file (call_expression (identifier) (value_arguments (MISSING ")"))))'],
  [
    'foo(1,',
    '(source_file (call_expression (identifier) (value_arguments (value_argument (number_literal)) (MISSING ")"))))',
  ],
  ['import a.b.', '(source_file (import (qualified_identifier (identifier) (identifier)) (MISSING "*")))'],
  ['if (x)', '(source_file (if_expression condition: (identifier) consequence: (MISSING identifier)))'],
  [
    'val y by foo(',
    '(source_file (property_declaration (variable_declaration (identifier)) (property_delegate (call_expression (identifier) (value_arguments (MISSING ")"))))))',
  ],
  [
    'fun f() = foo(',
    '(source_file (function_declaration name: (identifier) (function_value_parameters) (function_body (call_expression (identifier) (value_arguments (MISSING ")"))))))',
  ],
];

test.each(cases)('preserves the completed structure of unfinished input %s', async (source, expected) => {
  await Parser.init();
  const parser = new Parser();
  parser.setLanguage(await Language.load(wasmPath));
  try {
    for (const padding of ['', '\n', ' ', '\t']) {
      const tree = parser.parse(source + padding)!;
      try {
        expect(tree.rootNode.toString(), JSON.stringify(source + padding)).toBe(expected);
      } finally {
        tree.delete();
      }
    }
  } finally {
    parser.delete();
  }
});
