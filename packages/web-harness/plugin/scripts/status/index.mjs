// Writes .project/status.md from the project's files and git history. Zero dependencies.
// Run from the project root: node .claude/skills/web-harness/scripts/status/index.mjs
// Deterministic on purpose: no branch, HEAD sha or timestamp, and everything sorted,
// so regenerating with no real change leaves git clean.

import { writeFileSync } from 'node:fs';
import { readApproval } from '../shared/approval.mjs';
import { generatedNote, requireProjectRoot } from '../shared/cli.mjs';
import { readConfig } from '../shared/config.mjs';
import { BRIEF_PATH, FIT_PATH } from '../shared/constants.mjs';
import { buildChecks } from './checks/checks.mjs';
import { HEADINGS, STATUS_PATH } from './constants.mjs';
import { RECORD_FORMATS } from './formats.mjs';
import { section } from './layout.mjs';
import { loadEntries } from './records.mjs';
import { loadRoles } from './roles.mjs';
import { buildAssumptions } from './sections/assumptions.mjs';
import { buildDecisions } from './sections/decisions.mjs';
import { buildKickoff } from './sections/kickoff.mjs';
import { buildOutOfHarness } from './sections/out-of-harness.mjs';
import { buildWaitingOnHumans } from './sections/waiting.mjs';


const NAME = 'status';


const main = () =>
{
  const { isShallow } = requireProjectRoot(NAME);

  const config = readConfig('.');
  const roles = loadRoles(config);
  const brief = readApproval(BRIEF_PATH, config);
  const fit = readApproval(FIT_PATH, config);
  const folders = Object.fromEntries(Object.entries(RECORD_FORMATS).map(([kind, { folder }]) => [kind, loadEntries(folder)]));
  const { decision: decisions, question: questions, assumption: assumptions } = folders;
  const lines = [
    '# Status',
    '',
    generatedNote(NAME),
    '',
    ...section(HEADINGS.kickoff, buildKickoff(brief, fit, config)),
    ...section(HEADINGS.waiting, buildWaitingOnHumans(questions, roles.identifiers)),
    ...section(HEADINGS.assumptions, buildAssumptions(assumptions, roles.identifiers)),
    ...section(HEADINGS.decisions, buildDecisions(decisions)),
    ...section(HEADINGS.outOfHarness, buildOutOfHarness(isShallow)),
    ...section(HEADINGS.checks, buildChecks(config, roles, folders)),
  ];
  writeFileSync(STATUS_PATH, lines.join('\n'));
};

main();
