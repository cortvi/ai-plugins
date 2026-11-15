import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { decisionOf, makeRepo, reasonOf, runScript, runScriptRaw, writeFile } from './helpers.mjs';


const check = (root, command, tool = 'Bash', mode = undefined) => runScript('cms-guard.mjs', {
  cwd: root,
  hook_event_name: 'PreToolUse',
  tool_name: tool,
  tool_input: { command },
  permission_mode: mode,
});

const assertAsks = (root, commands, pattern = /lead developer authorized/) =>
{
  for (const command of commands)
  {
    const result = check(root, command);

    assert.equal(result.status, 0, command);
    assert.equal(decisionOf(result), 'ask', command);
    assert.match(reasonOf(result), pattern, command);
  }
};

const assertAllowed = (root, commands) =>
{
  for (const command of commands)
  {
    const result = check(root, command);

    assert.equal(result.status, 0, command);
    assert.equal(decisionOf(result), null, `${command} -> ${reasonOf(result)}`);
  }
};


describe('cms-guard', () =>
{
  const root = makeRepo();

  describe('Sanity', () =>
  {
    it('asks about writes that name the protected dataset', () =>
    {
      assertAsks(root, [
        'sanity datasets delete production',
        'sanity datasets create production',
        'sanity dataset delete production --force',
        'sanity documents delete abc -d production',
        'sanity documents create doc.json --dataset=production',
        'sanity datasets import data.tar.gz production',
        'sanity datasets import data.tar.gz -d production',
        'sanity datasets copy staging production',
        'sanity datasets alias link ~live production',
        'sanity datasets visibility set production private',
        'sanity migrations run fix-slugs --no-dry-run --dataset production',
        'sanity exec seed.ts --with-user-token -d production',
        'sanity api data/mutate/production --input body.json',
        'sanity api \'data/query/production\' -X POST',
      ], /protected "production"/);
    });

    it('asks about writes that name no dataset: an implicit one counts as protected', () =>
    {
      assertAsks(root, [
        'sanity datasets copy',
        'sanity datasets copy staging',
        'sanity datasets import data.tar.gz',
        'sanity documents create doc.json',
        'sanity documents delete abc',
        'sanity migrations run fix-slugs --no-dry-run',
        'sanity exec seed.ts --with-user-token',
        'sanity exec seed.ts --with-user-token -- --dataset staging',
        'sanity api data/mutate/{dataset} --input body.json',
        'sanity api projects -X DELETE',
        'sanity api projects -f name=x',
      ], /without naming a dataset/);
    });

    it('sees the CLI through npx, pnpm exec, pnpm dlx and a pnpm filter', () =>
    {
      assertAsks(root, [
        'npx sanity datasets delete production',
        'npx sanity@latest datasets delete production',
        'npx --yes @sanity/cli datasets delete production',
        'pnpm exec sanity documents create doc.json',
        'pnpm dlx sanity@latest datasets import data.tar.gz',
        'pnpm --filter studio exec sanity datasets delete production',
        'pnpm sanity datasets delete production',
        './node_modules/.bin/sanity datasets delete production',
        'cd studio && npx sanity documents delete abc',
        'bash -c "npx sanity datasets delete production"',
      ]);
    });

    it('allows writes that name a non-protected dataset', () =>
    {
      assertAllowed(root, [
        'sanity datasets delete staging',
        'sanity datasets create preview-123',
        'sanity documents create doc.json --dataset staging',
        'sanity documents delete abc -d staging',
        'sanity datasets import data.tar.gz staging',
        'sanity datasets import data.tar.gz -d staging',
        'sanity datasets copy production staging',
        'sanity datasets alias create ~preview preview-123',
        'sanity datasets visibility set staging private',
        'sanity migrations run fix-slugs --no-dry-run --dataset staging',
        'sanity exec seed.ts --with-user-token --dataset staging',
        'sanity api data/mutate/staging --input body.json',
        'sanity api projects -X POST -d staging',
        'npx sanity datasets delete staging',
        'pnpm --filter studio exec sanity documents delete abc --dataset staging',
      ]);
    });

    it('allows reads and dry runs', () =>
    {
      assertAllowed(root, [
        'sanity datasets list',
        'sanity datasets export production',
        'sanity documents query \'*[_type == "page"]\' --dataset production',
        'sanity documents get abc',
        'sanity migrations run fix-slugs',
        'sanity migrations list',
        'sanity exec seed.ts',
        'sanity api projects',
        'sanity api data/query/production -X GET',
        'sanity dev',
        'sanity build',
        'pnpm add sanity',
        'git commit -m "document sanity datasets delete production"',
      ]);
    });
  });

  describe('DatoCMS', () =>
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

    it('sees the CLI through npx, pnpm exec and pnpm dlx', () =>
    {
      assertAsks(root, [
        'npx datocms migrations:run --in-place',
        'npx @datocms/cli@latest maintenance:on',
        'pnpm exec datocms environments:promote',
        'pnpm dlx datocms cma:call items list',
      ]);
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

  describe('protectedDatasets in .project/config.json', () =>
  {
    it('uses the listed names instead of the default', () =>
    {
      const custom = makeRepo({ config: { protectedDatasets: ['Production', 'staging', 'main'] } });

      assertAsks(custom, [
        'sanity datasets delete staging',
        'sanity datasets delete production',
        'datocms migrations:run --in-place --source main',
      ]);
      assertAllowed(custom, [
        'sanity datasets delete dev',
        'datocms migrations:run --in-place --source sandbox-1',
      ]);
    });

    it('falls back to production when the file or the key is missing', () =>
    {
      const withoutKey = makeRepo({ config: { techLead: 'lead@example.com' } });

      assertAsks(root, ['sanity datasets delete production']);
      assertAsks(withoutKey, ['sanity datasets delete production']);
      assertAllowed(withoutKey, ['sanity datasets delete staging']);
    });

    it('exits 2 when the file is not valid', () =>
    {
      const broken = makeRepo();
      writeFile(join(broken, '.project', 'config.json'), '{ not json');
      const wrongShape = makeRepo({ config: { protectedDatasets: 'production' } });

      assert.equal(check(broken, 'sanity datasets delete staging').status, 2);
      assert.equal(check(wrongShape, 'sanity datasets delete staging').status, 2);
    });
  });

  describe('bypassPermissions', () =>
  {
    const commands = [
      ['a protected write', 'sanity datasets delete production', /protected "production"/],
      ['a write that names no dataset', 'sanity documents create doc.json', /without naming a dataset/],
      ['environments:promote', 'datocms environments:promote sandbox-1', /makes an environment the primary one/],
    ];

    it('denies what it asks about otherwise, with a reason written for Claude', () =>
    {
      for (const [label, command, pattern] of commands)
      {
        const result = check(root, command, 'Bash', 'bypassPermissions');

        assert.equal(result.status, 0, label);
        assert.equal(decisionOf(result), 'deny', label);
        assert.match(reasonOf(result), pattern, label);
        assert.match(reasonOf(result), /skips permission prompts.*the developer.*runs the command themselves/, label);
        assert.doesNotMatch(reasonOf(result), /Approve only/, label);
      }
    });

    it('still asks in the other modes and when the mode is missing', () =>
    {
      for (const [label, command] of commands)
      {
        for (const mode of ['default', 'plan', 'acceptEdits', 'auto', 'dontAsk', undefined])
        {
          assert.equal(decisionOf(check(root, command, 'Bash', mode)), 'ask', `${label} (${mode})`);
        }
      }
    });

    it('allows what is not protected', () =>
    {
      for (const command of ['sanity datasets delete staging', 'datocms environments:fork main sandbox-2', 'sanity datasets list'])
      {
        const result = check(root, command, 'Bash', 'bypassPermissions');

        assert.equal(result.status, 0, command);
        assert.equal(decisionOf(result), null, `${command} -> ${reasonOf(result)}`);
      }
    });
  });

  describe('where it runs', () =>
  {
    it('does nothing without .project/', () =>
    {
      const bare = makeRepo({ hasProject: false });

      assertAllowed(bare, ['sanity datasets delete production', 'datocms maintenance:on']);
    });

    it('guards the PowerShell tool as well', () =>
    {
      const result = check(root, 'npx sanity datasets delete production', 'PowerShell');

      assert.equal(decisionOf(result), 'ask');
    });

    it('ignores commands that have nothing to do with a CMS', () =>
    {
      assertAllowed(root, ['pnpm lint', 'git status', 'ls -la']);
    });
  });

  describe('failing closed', () =>
  {
    it('exits 2 on input that is not JSON', () =>
    {
      assert.equal(runScriptRaw('cms-guard.mjs', '').status, 2);
    });

    it('exits 2 when the tool input has no command', () =>
    {
      const result = runScript('cms-guard.mjs', { cwd: root, tool_name: 'Bash', tool_input: {} });

      assert.equal(result.status, 2);
    });
  });
});
