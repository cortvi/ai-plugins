import { deny, readInput, run } from '../shared/hook.mjs';
import { decide } from './decide.mjs';


run(async () =>
{
  const reason = decide(await readInput());

  if (reason) deny(reason);
});
