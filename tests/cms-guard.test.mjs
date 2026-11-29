import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { PLUGIN_ROOT, decisionOf, makeRepo, reasonOf, runScript, runScriptRaw, writeFile } from './helpers.mjs';


const check = (root, command, tool = 'Bash', mode = undefined) => runScript('cms-guard.mjs', {
  cwd: root,
  hook_event_name: 'PreToolUse',
  tool_name: tool,
  tool_input: { command },
  permission_mode: mode,
});

const assertAsks = (root, commands, pattern = /lead developer authorized/, tool = 'Bash') =>
{
  for (const command of commands)
  {
    const result = check(root, command, tool);

    assert.equal(result.status, 0, command);
    assert.equal(decisionOf(result), 'ask', command);
    assert.match(reasonOf(result), pattern, command);
  }
};

const assertAllowed = (root, commands, tool = 'Bash') =>
{
  for (const command of commands)
  {
    const result = check(root, command, tool);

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

    it('sees the CLI when node runs it by its bin path', () =>
    {
      assertAsks(root, [
        'node node_modules/sanity/bin/sanity.js dataset delete production',
        'node ./node_modules/sanity/bin/sanity.js datasets delete production',
        'node /work/site/node_modules/sanity/bin/sanity.js datasets delete production',
        'node node_modules/@sanity/cli/bin/sanity.js documents create doc.json',
        'node node_modules/.pnpm/sanity@3.60.0/node_modules/sanity/bin/sanity.js datasets delete production',
        'cd studio && node ../node_modules/sanity/bin/sanity.js documents delete abc',
      ]);
      assertAsks(root, ['node node_modules\\sanity\\bin\\sanity.js dataset delete production'], /protected "production"/, 'PowerShell');
      assertAllowed(root, [
        'node node_modules/sanity/bin/sanity.js dataset delete staging',
        'node node_modules/sanity/bin/sanity.js datasets list',
        'node node_modules/vite/bin/vite.js build',
        'node node_modules/not-sanity/bin/sanity.js dataset delete production',
      ]);
    });

    it('counts a dataset given as a variable or a substitution as not named', () =>
    {
      assertAsks(root, [
        'sanity datasets delete $DATASET',
        'sanity datasets delete "${DATASET}"',
        'sanity datasets delete $(cat dataset.txt)',
        'sanity datasets delete `cat dataset.txt`',
        'sanity documents create doc.json -d "$DATASET"',
        'sanity documents create doc.json --dataset=$DATASET',
      ], /without naming a dataset/);
      assertAllowed(root, ['sanity datasets delete staging `date`', 'sanity datasets delete staging $EXTRA']);
    });

    it('keeps the arguments after a substitution', () =>
    {
      assertAsks(root, ['sanity documents create `echo doc.json` -d production', 'sanity documents create $(echo doc.json) --dataset production'], /protected "production"/);
    });

    it('does not read a redirect descriptor as the dataset', () =>
    {
      assertAsks(root, ['sanity dataset delete 2>&1', 'sanity documents create doc.json 2>/dev/null'], /without naming a dataset/);
      assertAsks(root, ['sanity datasets delete production 2>&1'], /protected "production"/);
      assertAllowed(root, ['sanity datasets delete staging 2>&1', 'sanity datasets list 2>&1', 'sanity datasets delete staging &>/dev/null']);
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

    it('sees the CLI when node runs it by its bin path', () =>
    {
      assertAsks(root, [
        'node node_modules/datocms/bin/run environments:promote',
        'node ./node_modules/datocms/bin/run maintenance:on',
        'node node_modules/@datocms/cli/bin/run environments:destroy production',
        'node node_modules/.bin/datocms cma:call items list',
      ]);
      assertAllowed(root, ['node node_modules/datocms/bin/run environments:fork main sandbox-2', 'node node_modules/datocms/bin/run environments:list']);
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

    it('does not read a redirect descriptor as the environment', () =>
    {
      assertAsks(root, ['datocms environments:destroy production 2>&1', 'datocms environments:fork main 2>&1'], /protected "production"|without naming/);
      assertAllowed(root, ['datocms environments:fork main sandbox-2 2>&1', 'datocms environments:list 2>&1']);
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

    it('falls back to production and main when the file or the key is missing', () =>
    {
      const withoutKey = makeRepo({ config: { techLead: 'lead@example.com' } });

      assertAsks(root, ['sanity datasets delete production', 'datocms environments:destroy main']);
      assertAsks(withoutKey, ['sanity datasets delete production', 'datocms environments:destroy main']);
      assertAllowed(withoutKey, ['sanity datasets delete staging', 'datocms environments:destroy sandbox-1']);
    });

    it('protects Dato\'s primary environment, main, by default in every write that names an environment', () =>
    {
      assertAsks(root, [
        'datocms environments:destroy main',
        'datocms environments:rename main old',
        'datocms environments:fork sandbox-1 main',
        'datocms migrations:run --in-place --source main',
        'sanity datasets delete main',
      ], /protected "main"/);
      assertAllowed(makeRepo({ config: { protectedDatasets: ['production'] } }), ['datocms environments:destroy main']);
    });

    it('has the same default in the config that /init-harness copies', () =>
    {
      const template = JSON.parse(readFileSync(join(PLUGIN_ROOT, 'skills', 'init-harness', 'files', '.project', 'config.json'), 'utf8'));
      const initialised = makeRepo({ config: template });

      assertAsks(initialised, ['sanity datasets delete production', 'datocms environments:destroy main']);
      assertAllowed(initialised, ['sanity datasets delete staging']);
    });

    it('reads a config that starts with a byte order mark, as PowerShell 5.1 writes it', () =>
    {
      const custom = makeRepo();
      writeFile(join(custom, '.project', 'config.json'), `﻿${JSON.stringify({ protectedDatasets: ['staging'] })}`);
      const withoutKey = makeRepo();
      writeFile(join(withoutKey, '.project', 'config.json'), `﻿${JSON.stringify({ techLead: 'lead@example.com' })}`);

      assertAsks(custom, ['sanity datasets delete staging']);
      assertAllowed(custom, ['sanity datasets delete production']);
      assertAsks(withoutKey, ['sanity datasets delete production', 'datocms environments:destroy main']);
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
        for (const mode of ['default', 'plan', 'acceptEdits', undefined])
        {
          assert.equal(decisionOf(check(root, command, 'Bash', mode)), 'ask', `${label} (${mode})`);
        }
      }
    });

    // Pinned as they are today. The hook only knows `bypassPermissions`: in `auto` and `dontAsk` it asks like in any other mode,
    // and nobody (`dontAsk`) or the auto classifier (`auto`) may answer that prompt, which is outside the hook's reach:
    it('asks in auto and dontAsk as well, and does not deny', () =>
    {
      for (const [label, command, pattern] of commands)
      {
        for (const mode of ['auto', 'dontAsk'])
        {
          const result = check(root, command, 'Bash', mode);

          assert.equal(result.status, 0, `${label} (${mode})`);
          assert.equal(decisionOf(result), 'ask', `${label} (${mode})`);
          assert.match(reasonOf(result), pattern, `${label} (${mode})`);
          assert.match(reasonOf(result), /Approve only if the lead developer authorized this write/, `${label} (${mode})`);
        }
      }
    });

    it('allows what is not protected in auto and dontAsk', () =>
    {
      for (const mode of ['auto', 'dontAsk'])
      {
        assert.equal(decisionOf(check(root, 'sanity datasets delete staging', 'Bash', mode)), null, mode);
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

    it('reads the command in the syntax of the tool that sends it', () =>
    {
      // A path that ends in a backslash must not swallow the rest of a PowerShell command:
      assertAsks(root, [
        'Test-Path "C:\\proj\\" ; sanity datasets delete production',
        'Join-Path "a\\" "b"; npx datocms environments:promote sandbox-1',
      ], /protected|primary one/, 'PowerShell');
      assertAllowed(root, ['echo "x\\" ; sanity datasets delete production ; "'], 'Bash');
      assertAsks(root, ['echo "x\\" ; sanity datasets delete production ; "'], /protected "production"/, 'PowerShell');
      assertAsks(root, [
        'iex "sanity datasets delete production"',
        'Invoke-Expression \'datocms maintenance:on\'',
        'pwsh -co "sanity datasets delete production"',
        'powershell -NoProfile -COMMAND \'Test-Path "C:\\a\\" ; sanity datasets delete production\'',
      ], /protected|without naming/, 'PowerShell');
    });

    it('ignores comments, and a string that only holds a substitution next to the text', () =>
    {
      assertAllowed(root, [
        'ls # sanity datasets delete production',
        '# don\'t run sanity datasets delete production\nls',
        'git commit -m "bump $(date) ; sanity datasets delete production"',
      ]);
      assertAllowed(root, ['git commit -m "bump $(Get-Date) ; sanity datasets delete production"', 'ls <# sanity datasets delete production #>'], 'PowerShell');
      assertAsks(root, ['# note\nsanity datasets delete production', 'git commit -m "x $(sanity datasets delete production)"']);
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
