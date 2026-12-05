import { PROJECT_DIR } from '../shared/constants.mjs';


export const COVERAGE_PATH = `${PROJECT_DIR}/coverage.md`;

// One emoji, one meaning (the list is in .claude/skills/web-harness/emoji.md):
export const GAPS_HEADING = '🕳️ Gaps';
export const FOLDER_MARKER = '📁';
export const FILE_MARKER = '🧪';
export const IMPORTS_MARKER = '📦';
export const KIND_MARKERS = {
  todo: '📝 **todo**',
  fixme: '🔧 **fixme**',
  skipped: '⏭️ **skipped**',
  only: '🎯 **only**',
};
export const TITLE_SEPARATOR = ' › ';
