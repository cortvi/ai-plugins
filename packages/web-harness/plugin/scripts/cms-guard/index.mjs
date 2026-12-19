import { askOrDeny, readInput, run } from '../shared/hook.mjs';
import { decide } from './decide.mjs';


const NOTES = {
  approve: 'Approve only if the lead developer authorized this write.',
  instead: 'Tell the developer, who runs the command themselves once the lead developer has authorized it.',
};


run(async () =>
{
  const input = await readInput();
  const reason = decide(input);

  if (reason) askOrDeny(input, reason, NOTES);
});
