import { SmokeSuite } from '../../harness/types/SmokeSuite';
import { defineEmailReceiveSmoke } from './config/defineEmailReceiveSmoke';
import { askRunEmailReceiveAtRootTest } from './logic/askRunEmailReceiveAtRootTest';
import { askRunEmailReceiveTest } from './logic/askRunEmailReceiveTest';

/** Inbound email to our own receiving domain, and to one address at the site root. Deployed only. */
export const emailReceiveSmokeSuite: SmokeSuite = {
  defineConfig: defineEmailReceiveSmoke,
  tests: [
    {
      name: 'emailReceive',
      askRun: askRunEmailReceiveTest,
      deployedOnly: true,
    },
    {
      name: 'emailReceiveAtRoot',
      askRun: askRunEmailReceiveAtRootTest,
      deployedOnly: true,
    },
  ],
};
