// The packages a record names.

import { ROOT_PACKAGE } from './constants.mjs';


// The folders a `packages` value lists, the `root` of the whole repo included:
export const splitPackages = (value = '') => value.split(/\s+/).filter(Boolean);

// The package folders of a record. A record of the root, or with no `packages` (a broken one still shows), has none:
export const packagesOf = ({ data }) => splitPackages(data.packages).filter((path) => path !== ROOT_PACKAGE);
