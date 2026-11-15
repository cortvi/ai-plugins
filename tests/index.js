// `node --test tests/` hands the folder to Node as a single module (it no longer scans folders),
// so loading it must pull in every test file. CommonJS on purpose, so it needs no package.json:
import('node:fs').then(async ({ readdirSync }) =>
{
  const files = readdirSync(__dirname, { recursive: true }).filter((file) => file.endsWith('.test.mjs')).sort();
  const results = await Promise.allSettled(files.map((file) => import(`./${file.replaceAll('\\', '/')}`)));

  // A file that fails to load (a missing dependency, say) fails the run without hiding the others:
  for (const result of results.filter((item) => item.status === 'rejected'))
  {
    console.error(result.reason);
    process.exitCode = 1;
  }
});
