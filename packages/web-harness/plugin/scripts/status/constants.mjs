import { PROJECT_DIR } from '../shared/constants.mjs';


export const DECISIONS_DIR = `${PROJECT_DIR}/decisions`;
export const QUESTIONS_DIR = `${PROJECT_DIR}/questions`;
export const ASSUMPTIONS_DIR = `${PROJECT_DIR}/assumptions`;
export const CONFIG_PATH = `${PROJECT_DIR}/config.json`;
export const BRIEF_PATH = `${PROJECT_DIR}/brief.md`;
export const STACK_PATH = `${PROJECT_DIR}/stack.md`;
export const STATUS_PATH = `${PROJECT_DIR}/status.md`;

export const UNASSIGNED = 'unassigned';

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
export const BLOCKING_MARKER = '🚨 **Blocking**';
export const REFERENCE_MARKER = '↪';
export const FILE_MARKER = '📄';
export const PASS_MARKER = '✅';

export const DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;
