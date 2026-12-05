import { describe, it } from 'node:test';
import { makeRepo } from '../helpers.mjs';
import { assertAllowed, assertAsks, root } from './fixtures.mjs';


describe('cms-guard DatoCMS', () =>
{
  it('asks about writes that name no environment, or the protected one', () =>
  {
    assertAsks(root, [
      'datocms migrations:run --in-place',
      'datocms migrations:run --in-place --source production',
      'datocms migrations:run --allow-primary',
      'datocms environments:destroy production',
      'datocms environments:promote',
      'datocms environments:rename production old',
      'datocms environments:fork main production',
      'datocms environments:fork main',
      'datocms maintenance:on',
      'datocms maintenance:off',
      'datocms cma:call items create --data=\'{"title":"x"}\'',
      'datocms cma:script script.ts',
      'datocms environments destroy production',
    ]);
  });

  it('always asks about environments:promote, whatever environment it names', () =>
  {
    assertAsks(root, [
      'datocms environments:promote sandbox-1',
      'datocms environments:promote production',
      'datocms environments promote sandbox-1',
      'npx datocms environments:promote sandbox-1',
    ], /makes an environment the primary one/);
    assertAsks(makeRepo({ config: { protectedDatasets: [] } }), ['datocms environments:promote sandbox-1'], /primary one/);
  });

  it('sees the CLI through npx and pnpm exec', () =>
  {
    assertAsks(root, [
      'npx datocms migrations:run --in-place',
      'npx @datocms/cli@latest maintenance:on',
      'pnpm exec datocms environments:promote',
    ]);
  });

  it('sees the CLI when node runs it by its bin path', () =>
  {
    assertAsks(root, [
      'node node_modules/datocms/bin/run environments:promote',
      'node node_modules/@datocms/cli/bin/run environments:destroy production',
      'node node_modules/.bin/datocms cma:call items list',
    ]);
    assertAllowed(root, ['node node_modules/datocms/bin/run environments:fork main sandbox-2']);
  });

  it('does not shift the arguments after a flag that takes a value', () =>
  {
    assertAsks(root, [
      'datocms environments:fork --api-token T main production',
      'datocms environments:fork main production --api-token T',
      'datocms environments:destroy --api-token=T production',
      'datocms environments:destroy --profile ci --log-level DEBUG production',
      'datocms environments:rename --config-file ci.json --log-mode stdout production old',
      'datocms environments:fork --base-url https://example.com main main',
      'datocms migrations:run --in-place --api-token T --source production',
    ], /protected "production"|protected "main"/);
    assertAllowed(root, [
      'datocms environments:fork --api-token T main sandbox-2',
      'datocms environments:fork main sandbox-2 --api-token T --log-level NONE',
      'datocms environments:destroy --api-token=T sandbox-1',
      'datocms environments:destroy --profile ci --log-level DEBUG sandbox-1',
      'datocms environments:rename --config-file ci.json --log-mode stdout sandbox-1 sandbox-2',
      'datocms migrations:run --in-place --api-token T --source sandbox-1',
    ]);
  });

  it('counts an environment given as a variable or a substitution as not named', () =>
  {
    assertAsks(root, [
      'datocms environments:destroy $ENV_NAME',
      'datocms environments:fork main $(cat env.txt)',
      'datocms environments:fork main `cat env.txt`',
      'datocms migrations:run --in-place --source "$ENV_NAME"',
    ], /without naming/);
  });

  it('allows writes that name a non-protected environment', () =>
  {
    assertAllowed(root, [
      'datocms migrations:run --in-place --source sandbox-1',
      'datocms migrations:run --source main --destination sandbox-2',
      'datocms migrations:run',
      'datocms environments:destroy sandbox-1',
      'datocms environments:rename sandbox-1 sandbox-2',
      'datocms environments:fork main sandbox-2',
      'datocms environments destroy sandbox-1',
      'npx datocms environments:fork main sandbox-3 --fast',
    ]);
  });

  it('allows commands that are not writes', () =>
  {
    assertAllowed(root, [
      'datocms environments:list',
      'datocms migrations:new add-title',
      'datocms migrations:run --dry-run',
    ]);
  });
});
