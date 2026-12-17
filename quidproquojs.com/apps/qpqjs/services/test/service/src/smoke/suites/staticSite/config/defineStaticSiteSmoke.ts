import { defineWebEntry, QPQConfig } from 'quidproquo';

import { STATIC_SITE_SUBDOMAIN } from '../constants/STATIC_SITE_SUBDOMAIN';

/**
 * The static site demo: plain html files in `service/static-demo`, one per page, served on
 * `static-demo.<root domain>` with clean urls and a real not-found page. The web entry owns its
 * bucket and uploads the folder on deploy. The build path is relative to the service's src root.
 */
export const defineStaticSiteSmoke = (): QPQConfig => [
  defineWebEntry('static-demo', {
    buildPath: '../static-demo',
    cacheSettingsName: 'default',
    domain: { subDomainName: STATIC_SITE_SUBDOMAIN, onRootDomain: true },
    cleanUrls: true,
    notFoundPage: '404.html',
  }),
];
