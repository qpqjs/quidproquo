import { isDefined, QPQConfig, qpqCoreUtils, QpqFunctionRuntime } from '@qpqjs/core';

import {
  ApiKeyQPQWebServerConfigSetting,
  CertificateQPQWebServerConfigSetting,
  DefaultRouteOptionsQPQWebServerConfigSetting,
  DomainProxyQPQWebServerConfigSetting,
  EmailReceivingDomainQPQWebServerConfigSetting,
  FileUploadSettings,
  FileUploadSettingsQPQWebServerConfigSetting,
  QPQWebServerConfigSettingType,
  RouteQPQWebServerConfigSetting,
  SeoQPQWebServerConfigSetting,
  ServiceFunctionQPQWebServerConfigSetting,
  SubdomainRedirectQPQWebServerConfigSetting,
} from '../config';
import { WebEntryQPQWebServerConfigSetting } from '../config';
import { getDnsConfig } from '../config/settings/dns/logic/getDnsConfig';
import { getOwnedWebsocketConfigs } from '../config/settings/websocket/logic';

export const getAllRoutes = (qpqConfig: QPQConfig): RouteQPQWebServerConfigSetting[] => {
  const routes = qpqCoreUtils.getConfigSettings<RouteQPQWebServerConfigSetting>(qpqConfig, QPQWebServerConfigSettingType.Route);

  return routes;
};

export const getAllApiKeyConfigs = (qpqConfig: QPQConfig): ApiKeyQPQWebServerConfigSetting[] => {
  const apiKeyConfigs = qpqCoreUtils.getConfigSettings<ApiKeyQPQWebServerConfigSetting>(qpqConfig, QPQWebServerConfigSettingType.ApiKey);

  return apiKeyConfigs;
};

export const getAllSeo = (qpqConfig: QPQConfig): SeoQPQWebServerConfigSetting[] => {
  const seoConfigs = qpqCoreUtils.getConfigSettings<SeoQPQWebServerConfigSetting>(qpqConfig, QPQWebServerConfigSettingType.Seo);

  return seoConfigs;
};

export const getAllServiceFunctions = (qpqConfig: QPQConfig): ServiceFunctionQPQWebServerConfigSetting[] => {
  const serviceFunctions = qpqCoreUtils.getConfigSettings<ServiceFunctionQPQWebServerConfigSetting>(
    qpqConfig,
    QPQWebServerConfigSettingType.ServiceFunction,
  );

  return serviceFunctions;
};

export const getOwnedServiceFunctions = (qpqConfig: QPQConfig): ServiceFunctionQPQWebServerConfigSetting[] => {
  const serviceFunctions = getAllServiceFunctions(qpqConfig);

  return qpqCoreUtils.getOwnedItems(serviceFunctions, qpqConfig);
};

const getAllWebsocketSrcEntries = (qpqConfig: QPQConfig): QpqFunctionRuntime[] => {
  return getOwnedWebsocketConfigs(qpqConfig)
    .flatMap((s) => [s.eventProcessors.onConnect, s.eventProcessors.onDisconnect, s.eventProcessors.onMessage])
    .filter(isDefined);
};

// Used in bundlers to know where and what to build and index
// Events, routes, etc
export const getAllSrcEntries = (configs: QPQConfig): QpqFunctionRuntime[] => {
  // The domain resolver pointer is a QpqPureFunction, structurally an advanced runtime, so
  // the same loader bundles and serves it.
  const domainResolver = getDnsConfig(configs)?.resolver;

  return qpqCoreUtils.expandSrcEntriesWithActionProcessors([
    ...getAllRoutes(configs).map((r) => r.runtime),
    ...getAllSeo(configs).map((seo) => seo.runtime),
    ...getAllServiceFunctions(configs).map((sf) => sf.runtime),
    ...getAllWebsocketSrcEntries(configs),
    ...(domainResolver ? [domainResolver] : []),
  ]);
};

export const getWebEntry = (configs: QPQConfig): string => {
  const webEntry = qpqCoreUtils.getConfigSetting<WebEntryQPQWebServerConfigSetting>(configs, QPQWebServerConfigSettingType.WebEntry);

  if (!webEntry?.buildPath) {
    throw new Error('please use defineWebEntry in your qpq config');
  }

  return webEntry?.buildPath;
};

export const getSubdomainRedirects = (configs: QPQConfig): SubdomainRedirectQPQWebServerConfigSetting[] => {
  const subdomainRedirects = qpqCoreUtils.getConfigSettings<SubdomainRedirectQPQWebServerConfigSetting>(
    configs,
    QPQWebServerConfigSettingType.SubdomainRedirect,
  );

  return subdomainRedirects;
};

export const getWebEntryConfigs = (configs: QPQConfig): WebEntryQPQWebServerConfigSetting[] => {
  return qpqCoreUtils.getConfigSettings<WebEntryQPQWebServerConfigSetting>(configs, QPQWebServerConfigSettingType.WebEntry);
};

export const getDomainProxyConfigs = (configs: QPQConfig): DomainProxyQPQWebServerConfigSetting[] => {
  return qpqCoreUtils.getConfigSettings<DomainProxyQPQWebServerConfigSetting>(configs, QPQWebServerConfigSettingType.DomainProxy);
};

export const getAllOwnedCertificateConfigs = (qpqConfig: QPQConfig): CertificateQPQWebServerConfigSetting[] => {
  const certificateSettings = qpqCoreUtils.getConfigSettings<CertificateQPQWebServerConfigSetting>(
    qpqConfig,
    QPQWebServerConfigSettingType.Certificate,
  );

  return qpqCoreUtils.getOwnedItems(certificateSettings, qpqConfig);
};

export const isStorageDriveWebEntryOrigin = (qpqConfig: QPQConfig, storageDriveName: string): boolean => {
  return getWebEntryConfigs(qpqConfig).some((webEntry) => webEntry.storageDrive.sourceStorageDrive === storageDriveName);
};

/**
 * The web entry that hands out signed CDN links for a storage drive (`privateCDNForStorageDriveLinks`),
 * or undefined when the drive's links come straight from its bucket. At most one entry may do this for a
 * drive; more than one is refused, since the drive's links could only point at one of them.
 */
export const getPrivateCDNWebEntryForStorageDrive = (
  qpqConfig: QPQConfig,
  storageDriveName: string,
): WebEntryQPQWebServerConfigSetting | undefined => {
  const webEntries = getWebEntryConfigs(qpqConfig).filter(
    (webEntry) => webEntry.privateCDNForStorageDriveLinks && webEntry.storageDrive.sourceStorageDrive === storageDriveName,
  );

  if (webEntries.length > 1) {
    throw new Error(
      `Storage drive [${storageDriveName}] has more than one web entry with privateCDNForStorageDriveLinks: ${webEntries.map((webEntry) => webEntry.name).join(', ')}`,
    );
  }

  return webEntries[0];
};

/**
 * Why a web entry with `privateCDNForStorageDriveLinks` is set up wrongly, or null when it is fine (or the option is off).
 * A private links entry only fronts an existing drive: it never publishes files of its own.
 */
export const getPrivateCDNWebEntryProblem = (webEntry: WebEntryQPQWebServerConfigSetting): string | null => {
  if (!webEntry.privateCDNForStorageDriveLinks) {
    return null;
  }

  if (!webEntry.storageDrive.sourceStorageDrive) {
    return `Web entry [${webEntry.name}] has privateCDNForStorageDriveLinks but no storageDrive.sourceStorageDrive to serve`;
  }

  if (webEntry.storageDrive.autoUpload || webEntry.buildPath || webEntry.storageDrive.syncServiceViews) {
    return `Web entry [${webEntry.name}] has privateCDNForStorageDriveLinks, which cannot be combined with autoUpload, buildPath or syncServiceViews`;
  }

  return null;
};

// No default per-file ceiling: the platform applies its own request limit when the service
// declares none. The other defaults exist to bound parser memory rather than to be hit in practice.
export const defaultFileUploadSettings: FileUploadSettings = {
  maxFileCount: 10,
  maxFieldCount: 100,
  maxFieldSizeBytes: 1024 * 1024,
};

export const getFileUploadSettings = (qpqConfig: QPQConfig): FileUploadSettings => {
  const setting = qpqCoreUtils.getConfigSetting<FileUploadSettingsQPQWebServerConfigSetting>(
    qpqConfig,
    QPQWebServerConfigSettingType.FileUploadSettings,
  );

  return {
    ...defaultFileUploadSettings,
    ...Object.fromEntries(Object.entries(setting?.fileUploadSettings || {}).filter(([, value]) => isDefined(value))),
  };
};

export const getDefaultRouteSettings = (qpqConfig: QPQConfig): DefaultRouteOptionsQPQWebServerConfigSetting[] => {
  const defaultRouteSettings =
    qpqCoreUtils.getConfigSettings<DefaultRouteOptionsQPQWebServerConfigSetting>(qpqConfig, QPQWebServerConfigSettingType.DefaultRouteOptions) || [];

  return defaultRouteSettings;
};

export const getEmailReceivingDomainConfig = (qpqConfig: QPQConfig): EmailReceivingDomainQPQWebServerConfigSetting | undefined =>
  qpqCoreUtils.getConfigSetting<EmailReceivingDomainQPQWebServerConfigSetting>(qpqConfig, QPQWebServerConfigSettingType.EmailReceivingDomain);
