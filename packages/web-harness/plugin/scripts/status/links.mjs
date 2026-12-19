// Links to the records and the files status.md names.

import { BRIEF_PATH, CONFIG_PATH, FIT_PATH, PROJECT_DIR } from '../shared/constants.mjs';
import { code, escapeMarkdown, link } from '../shared/markdown.mjs';


// The path of a file of the project, from status.md (which sits in `.project/`):
const fromProject = (path) => (path.startsWith(`${PROJECT_DIR}/`) ? path.slice(PROJECT_DIR.length + 1) : `../${path}`);

export const CONFIG_LINK = link(code(CONFIG_PATH), fromProject(CONFIG_PATH));
export const BRIEF_LINK = link('brief.md', fromProject(BRIEF_PATH));
export const FIT_LINK = link('harness-fit.md', fromProject(FIT_PATH));
export const PACKAGE_LINK = link(code('package.json'), fromProject('package.json'));

export const linkRecord = ({ data, path }) => link(escapeMarkdown(data.id), fromProject(path));
