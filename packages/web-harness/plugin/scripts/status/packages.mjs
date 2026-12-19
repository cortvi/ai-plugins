// The packages a record names.

import { byText } from '../shared/sort.mjs';
import { ROOT_PACKAGE } from './constants.mjs';


// The folders a `packages` value lists, the `root` of the whole repo included:
export const splitPackages = (value = '') => value.split(/\s+/).filter(Boolean);

// The package folders of a record. A record of the root, or with no `packages` (a broken one still shows), has none:
const packagesOf = ({ data }) => splitPackages(data.packages).filter((path) => path !== ROOT_PACKAGE);

// The records of the root, and the records of each package as `[path, records]` sorted by path. A record that names several
// packages is in each, and every group keeps the order of `entries`:
export const groupByPackage = (entries) =>
{
  const packages = new Map();
  for (const entry of entries)
  {
    for (const path of packagesOf(entry)) packages.set(path, [...(packages.get(path) ?? []), entry]);
  }

  return {
    root: entries.filter((entry) => packagesOf(entry).length === 0),
    packages: [...packages].sort(([a], [b]) => byText(a, b)),
  };
};
