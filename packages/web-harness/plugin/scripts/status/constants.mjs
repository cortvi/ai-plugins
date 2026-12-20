import { PROJECT_DIR } from '../shared/constants.mjs';


export const STATUS_PATH = `${PROJECT_DIR}/status.md`;

export const UNASSIGNED = 'unassigned';
// What a record about the whole repo, or in a project that is not a monorepo, writes as its `packages`:
export const ROOT_PACKAGE = 'root';

// One emoji, one meaning (the list is in .claude/skills/web-harness/emoji.md):
export const HEADINGS = {
  kickoff: '🧭 Kickoff',
  waiting: '⏳ Waiting on humans',
  assumptions: '🤔 Open assumptions',
  decisions: '📌 Decisions',
  outOfHarness: '🔀 Out-of-harness changes',
  checks: '🩺 Checks',
};
export const RECIPIENT_MARKER = '👤';
export const PACKAGE_MARKER = '🔍';
export const BLOCKING_MARKER = '🚨 **Blocking**';
export const PASS_MARKER = '✅';
