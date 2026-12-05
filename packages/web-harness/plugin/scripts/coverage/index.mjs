// Writes .project/coverage.md from the project's test files. Zero dependencies.
// Run from the project root: node .claude/skills/web-harness/scripts/coverage/index.mjs
// Static on purpose: it reads the test files and never runs them. Deterministic: everything sorted,
// no timestamp, so regenerating with no real change leaves git clean.

import { writeFileSync } from 'node:fs';
import { requireProjectRoot } from '../shared/cli.mjs';
import { analyse } from './analyse.mjs';
import { COVERAGE_PATH } from './constants.mjs';
import { findTestFiles } from './find-files.mjs';
import { buildGaps } from './gaps.mjs';
import { buildHeader } from './header.mjs';
import { buildFolders } from './report.mjs';


const NAME = 'coverage';


const main = () =>
{
  requireProjectRoot(NAME);

  const files = findTestFiles().map(analyse);
  const lines = [
    ...buildHeader(NAME),
    ...(files.length > 0 ? [...buildGaps(files), ...buildFolders(files)] : ['No test files found.', '']),
  ];
  writeFileSync(COVERAGE_PATH, lines.join('\n'));
};

main();
