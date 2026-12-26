import { testCommand } from './run.js';

// The package ships a Wasm build, whose compiler and C library differ from the native ones. The first run downloads the
// WASI SDK.
testCommand(
  'parses the corpus in test/corpus as expected with the Wasm build',
  ['script/tree-sitter', 'test', '--wasm'],
  900_000
);
