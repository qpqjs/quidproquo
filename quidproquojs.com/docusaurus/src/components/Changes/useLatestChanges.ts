import { useEffect, useState } from 'react';

import { CHANGES_URL } from './CHANGES_URL';
import { ChangesFile } from './ChangesFile';
import { pickNewerChanges } from './pickNewerChanges';

/**
 * The released changes: the list this site was built with straight away, swapped for the one on the
 * repo's main branch once it has loaded. A failed load is not an error, the built-in list stays.
 */
export const useLatestChanges = (builtIn: ChangesFile): ChangesFile => {
  const [changes, setChanges] = useState(builtIn);

  useEffect(() => {
    let isCurrent = true;

    fetch(CHANGES_URL)
      .then((response) => (response.ok ? response.json() : null))
      .then((fetched: unknown) => {
        if (isCurrent) {
          setChanges(pickNewerChanges(builtIn, fetched));
        }
      })
      .catch(() => undefined);

    return () => {
      isCurrent = false;
    };
  }, [builtIn]);

  return changes;
};
