import { QPQConfig } from '@qpqjs/core';
import { qpqWebServerUtils } from '@qpqjs/webserver';

import { resolveDeployHostForRoot } from '../../../../utils/domain';

/**
 * The site root per root domain (`development.example.com`) when the app's receiving domain
 * also receives at the root, or none when it does not. The same host a defineEmailSender
 * verifies as its sending identity.
 */
export const resolveEmailRootReceivingHosts = (qpqConfig: QPQConfig): { rootDomain: string; host: string }[] => {
  const receivingDomain = qpqWebServerUtils.getEmailReceivingDomainConfig(qpqConfig);
  if (!receivingDomain?.receiveAtRoot) {
    return [];
  }

  return qpqWebServerUtils.getRootDomains(qpqConfig).map((rootDomain) => ({
    rootDomain,
    host: resolveDeployHostForRoot(qpqConfig, rootDomain, {}),
  }));
};
