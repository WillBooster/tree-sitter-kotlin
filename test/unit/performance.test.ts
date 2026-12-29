import fs from 'node:fs';
import path from 'node:path';

import { Language, Parser } from '@willbooster/web-tree-sitter';
import { expect, test } from 'vitest';

const Root = path.join(import.meta.dirname, '../..');
const WasmPath = path.join(Root, 'tree-sitter-kotlin.wasm');
await Parser.init();
const parser = new Parser();
parser.setLanguage(await Language.load(WasmPath));

test('uses a Wasm build built from the current parser', () => {
  const sources = ['tree-sitter.json', 'grammar.js', 'src/parser.c', 'src/scanner.c', 'src/tree_sitter/parser.h'].map(
    (name) => fs.statSync(path.join(Root, name)).mtimeMs
  );
  expect(
    Math.max(...sources) > fs.statSync(WasmPath).mtimeMs,
    'generation inputs or src/ changed after the Wasm build was built; run `bun run build/ci`'
  ).toBe(false);
});

test('recovers from an error on each line in linear time', { timeout: 60_000 }, () => {
  expectLinearTime((count) => '$ a\n'.repeat(count), 2000);
});

test('recovers from repeated unfinished destructuring types in linear time', { timeout: 60_000 }, () => {
  expectLinearTime((count) => `fun f() {\n${'  xs.map { (a, b):\n  println(i\n'.repeat(count)}}\n`, 500);
});

test('recovers from repeated trailing-dot imports with comments in linear time', { timeout: 60_000 }, () => {
  expectLinearTime((count) => 'import a.\n/* next */ import b.c\n'.repeat(count), 2000);
});

test('parses repeated unterminated block comments in linear time', { timeout: 60_000 }, () => {
  // A single parse can be shorter than the runner's thread CPU clock resolution.
  expectLinearTime((count) => `fun f() {\n${'  if (a) b\n  else /* x\n'.repeat(count)}}\n`, 2000, 20);
});

// A `/*` in an annotation's string is no comment, so the lookahead for a constructor or an accessor after the
// annotation must not scan it to the end of the input at every such annotation.
test('parses comment openers in annotation strings in linear time', { timeout: 60_000 }, () => {
  const unit = 'class X\n@A("a /* b")\nfun f() {}\nobject O {\n  val x: Int\n    @A("a) /* b")\n    get() = 1\n}\n$\n';
  expectLinearTime((count) => unit.repeat(count), 1000);
});

test(
  'recovers from repeated unfinished context parameters in type arguments in linear time',
  { timeout: 60_000 },
  () => {
    expectLinearTime((count) => `val x = ${'a<context('.repeat(count)}`, 2000);
  }
);

function expectLinearTime(createSource: (count: number) => string, count: number, repetitions = 1): void {
  const small = createSource(count);
  const large = createSource(count * 10);
  parseCpuTime(large, repetitions);
  parseCpuTime(large, repetitions);
  const growthLimit = 18;
  const cpuLimitMicros = 5_000_000;
  let smallFastest = Infinity;
  let largeFastest = Infinity;
  let largeRuns = 0;
  for (let smallRuns = 1; smallRuns <= 5; smallRuns++) {
    smallFastest = Math.min(smallFastest, parseCpuTime(small, repetitions));
    // A faster small sample can invalidate a pass. Save skipped large samples for that case.
    while (largeRuns < smallRuns) {
      if (largeFastest / smallFastest < growthLimit && largeFastest / repetitions < cpuLimitMicros) break;
      largeFastest = Math.min(largeFastest, parseCpuTime(large, repetitions));
      largeRuns++;
    }
  }
  expect(largeFastest / smallFastest).toBeLessThan(growthLimit);
  expect(largeFastest / repetitions).toBeLessThan(cpuLimitMicros);
}

function parseCpuTime(source: string, repetitions = 1): number {
  const trees = [];
  // Process CPU time includes background Wasm compilation and garbage collection, which can skew the ratio above 24.
  const start = process.threadCpuUsage();
  for (let i = 0; i < repetitions; i++) {
    trees.push(parser.parse(source));
  }
  const { system, user } = process.threadCpuUsage(start);
  for (const tree of trees) {
    if (!tree) throw new Error('The parser returned no tree');
    const { hasError } = tree.rootNode;
    tree.delete();
    expect(hasError).toBe(true);
  }
  return system + user;
}
