import { describe, it } from 'node:test';
import { assertAllowed, assertAsks, root } from './fixtures.mjs';


// Each CLI: its command word, its package, the script node runs, and a write the guard refuses next to one it allows:
const CLIS = [
  {
    name: 'sanity',
    package: '@sanity/cli',
    script: 'bin/sanity.js',
    blocked: 'datasets delete production',
    allowed: 'datasets delete staging',
  },
  {
    name: 'datocms',
    package: '@datocms/cli',
    script: 'bin/run',
    blocked: 'environments:destroy production',
    allowed: 'environments:destroy sandbox-1',
  },
];


describe('cms-guard finding the CLI', () =>
{
  for (const { name, package: scope, script, blocked, allowed } of CLIS)
  {
    describe(name, () =>
    {
      it('sees the CLI behind a package runner, a version tag, a scope, a path, a chain and bash -c', () =>
      {
        assertAsks(root, [
          `npx ${name} ${blocked}`,
          `npx ${name}@latest ${blocked}`,
          `npx --yes ${scope} ${blocked}`,
          `npx ${scope}@latest ${blocked}`,
          `pnpm exec ${name} ${blocked}`,
          `pnpm --filter studio exec ${name} ${blocked}`,
          `./node_modules/.bin/${name} ${blocked}`,
          `cd studio && npx ${name} ${blocked}`,
          `bash -c "npx ${name} ${blocked}"`,
        ], /protected "production"/);
        assertAllowed(root, [`npx ${name} ${allowed}`, `npx ${scope}@3.0.0 ${allowed}`]);
      });

      it('sees the CLI when node runs it by its bin path', () =>
      {
        assertAsks(root, [
          `node node_modules/${name}/${script} ${blocked}`,
          `node node_modules/${scope}/${script} ${blocked}`,
          `node node_modules/.pnpm/${name}@3.60.0/node_modules/${name}/${script} ${blocked}`,
          `node node_modules/.bin/${name} ${blocked}`,
          `cd studio && node ../node_modules/${name}/${script} ${blocked}`,
        ], /protected "production"/);
        assertAsks(root, [`node node_modules\\${name}\\${script.replace('/', '\\')} ${blocked}`], /protected "production"/, 'PowerShell');
        assertAllowed(root, [
          `node node_modules/${name}/${script} ${allowed}`,
          `node node_modules/vite/bin/vite.js build`,
          `node node_modules/not-${name}/${script} ${blocked}`,
        ]);
      });
    });
  }
});
