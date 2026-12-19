import { PROJECT_DIR } from '../shared/constants.mjs';


export const COVERAGE_PATH = `${PROJECT_DIR}/coverage.md`;

// One emoji, one meaning (the list is in .claude/skills/web-harness/emoji.md):
export const GAPS_HEADING = '🕳️ Gaps';
export const FOLDER_MARKER = '📁';
export const FILE_MARKER = '🧪';
export const IMPORTS_MARKER = '📦';
// The kinds a test or a suite is marked as, by the modifier `flag` that makes it one, in the order of precedence when it has several.
// A kind with an `isGap` that holds for a node (`it.todo`, `test.fixme`; a suite marked `fixme` is listed like any other) is a known
// missing test:
export const KINDS = {
  todo: {
    flag: 'todo',
    marker: '📝 **todo**',
    isGap: () => true,
  },
  fixme: {
    flag: 'fixme',
    marker: '🔧 **fixme**',
    isGap: ({ children }) => !children,
  },
  skipped: {
    flag: 'skip',
    marker: '⏭️ **skipped**',
    isGap: () => false,
  },
  only: {
    flag: 'only',
    marker: '🎯 **only**',
    isGap: () => false,
  },
};
export const TITLE_SEPARATOR = ' › ';
