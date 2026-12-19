import { programsOf } from './programs.mjs';


// The commands that change the working folder, by canonical name (`cd`, `chdir` and `sl` are aliases of `set-location`):
const DIRECTORY_COMMANDS = new Set(['set-location', 'push-location', 'pop-location']);


/**
 * Tells whether a segment changes the working folder, so the commands after it run somewhere else.
 * @param {string[]} segment The words of one command.
 * @returns {boolean} True when its command is `cd` or one of its kin.
 */
export const changesDirectory = (segment) => DIRECTORY_COMMANDS.has(programsOf(segment)[0]?.name);
