import { describe, it } from 'node:test';
import { assertAllowed, assertAsks, root } from './fixtures.mjs';


describe('cms-guard Sanity', () =>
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

  it('counts a dataset given as a variable, a substitution or a brace expansion as not named', () =>
  {
    assertAsks(root, [
      'sanity datasets delete $DATASET',
      'sanity datasets delete "${DATASET}"',
      'sanity datasets delete $(cat dataset.txt)',
      'sanity datasets delete `cat dataset.txt`',
      'sanity documents create doc.json -d "$DATASET"',
      'sanity documents create doc.json --dataset=$DATASET',
      'sanity documents create doc.json --dataset {production,staging}',
      'sanity datasets delete {production,staging}',
    ], /without naming a dataset/);
    assertAllowed(root, ['sanity datasets delete staging `date`', 'sanity datasets delete staging $EXTRA']);
  });

  it('reads the flags that take a value as Sanity\'s only, not as the ones of the other CLI', () =>
  {
    // `--source` takes a value in Dato, not in Sanity, so `production` stays a positional here:
    assertAsks(root, ['sanity datasets delete --source production'], /protected "production"/);
    assertAllowed(root, ['sanity datasets delete --source staging']);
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
    ]);
  });

  it('allows reads and dry runs', () =>
  {
    assertAllowed(root, [
      'sanity datasets export production',
      'sanity documents query \'*[_type == "page"]\' --dataset production',
      'sanity documents get abc',
      'sanity migrations run fix-slugs',
      'sanity migrations list',
      'sanity exec seed.ts',
      'sanity api projects',
      'sanity api data/query/production -X GET',
      'sanity dev',
      'pnpm add sanity',
      'git commit -m "document sanity datasets delete production"',
    ]);
  });
});
