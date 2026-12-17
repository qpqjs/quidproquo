import { SmokeSuite } from '../../harness/types/SmokeSuite';
import { defineStaticSiteSmoke } from './config/defineStaticSiteSmoke';
import { askRunStaticSiteCleanUrlTest } from './logic/askRunStaticSiteCleanUrlTest';
import { askRunStaticSiteHtmlRedirectTest } from './logic/askRunStaticSiteHtmlRedirectTest';
import { askRunStaticSiteNotFoundTest } from './logic/askRunStaticSiteNotFoundTest';

/**
 * The static site demo on `static-demo.<root domain>`: clean addresses, the redirect from `.html` and the
 * real not-found page, as CloudFront serves them. Deployed only, since the dev server hosts no web entry here.
 */
export const staticSiteSmokeSuite: SmokeSuite = {
  defineConfig: defineStaticSiteSmoke,
  tests: [
    { name: 'staticSiteCleanUrl', askRun: askRunStaticSiteCleanUrlTest, deployedOnly: true },
    { name: 'staticSiteHtmlRedirect', askRun: askRunStaticSiteHtmlRedirectTest, deployedOnly: true },
    { name: 'staticSiteNotFound', askRun: askRunStaticSiteNotFoundTest, deployedOnly: true },
  ],
};
