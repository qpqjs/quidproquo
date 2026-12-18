import { SmokeSuite } from '../../harness/types/SmokeSuite';
import { definePrivateCdnLinksSmoke } from './config/definePrivateCdnLinksSmoke';
import { askRunPrivateCdnLinksRefusalsTest } from './logic/askRunPrivateCdnLinksRefusalsTest';
import { askRunPrivateCdnLinksRoundTripTest } from './logic/askRunPrivateCdnLinksRoundTripTest';

/**
 * A storage drive behind a private web entry on `secure-files.<root domain>`: files go in and come out only through
 * signed CloudFront links. Deployed only, since the dev server hands out its own links.
 */
export const privateCdnLinksSmokeSuite: SmokeSuite = {
  defineConfig: definePrivateCdnLinksSmoke,
  tests: [
    { name: 'privateCdnLinksRoundTrip', askRun: askRunPrivateCdnLinksRoundTripTest, deployedOnly: true },
    { name: 'privateCdnLinksRefusals', askRun: askRunPrivateCdnLinksRefusalsTest, deployedOnly: true },
  ],
};
