import { askOrDeny, readInput, run } from '../shared/hook.mjs';
import { decide } from './decide.mjs';


const NOTES = {
  approve: 'Approve only if the lead developer authorized this edit.',
  instead: 'Tell the developer, who names the tech lead in the config and has the lead developer approve the brief and the harness fit first.',
};


run(async () =>
{
  const input = await readInput();
  const reason = decide(input);

  if (reason) askOrDeny(input, reason, NOTES);
});
