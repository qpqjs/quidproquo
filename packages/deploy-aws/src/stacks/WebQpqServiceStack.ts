import { qpqCoreUtils } from '@qpqjs/core';
import { qpqWebServerUtils } from '@qpqjs/webserver';

import { Construct } from 'constructs';

import { WebQpqWebserverDomainProxyConstruct, WebQpqWebserverStorageDriveCdnConstruct, WebQpqWebserverWebEntryConstruct } from '../constructs';
import { QpqServiceStack, QpqServiceStackProps } from './base/QpqServiceStack';
import { InfQpqServiceStack } from './InfQpqServiceStack';

export type WebQpqServiceStackProps = {
  infQpqServiceStack?: InfQpqServiceStack;
} & QpqServiceStackProps;

export class WebQpqServiceStack extends QpqServiceStack {
  constructor(scope: Construct, id: string, props: WebQpqServiceStackProps) {
    super(scope, id, props);

    if (props.infQpqServiceStack) {
      this.addDependency(props.infQpqServiceStack);
    }

    // Web entries
    qpqWebServerUtils.getWebEntryConfigs(props.qpqConfig).forEach(
      (setting) =>
        new WebQpqWebserverWebEntryConstruct(this, qpqCoreUtils.getUniqueKeyForSetting(setting), {
          qpqConfig: props.qpqConfig,

          webEntryConfig: setting,
        }),
    );

    // Storage drives served through a private CDN that only answers signed links
    qpqWebServerUtils.getStorageDriveCdnConfigs(props.qpqConfig).forEach(
      (setting) =>
        new WebQpqWebserverStorageDriveCdnConstruct(this, qpqCoreUtils.getUniqueKeyForSetting(setting), {
          qpqConfig: props.qpqConfig,

          storageDriveCdnConfig: setting,
        }),
    );

    qpqWebServerUtils.getDomainProxyConfigs(props.qpqConfig).forEach(
      (setting) =>
        new WebQpqWebserverDomainProxyConstruct(this, qpqCoreUtils.getUniqueKeyForSetting(setting), {
          qpqConfig: props.qpqConfig,

          domainProxyConfig: setting,
        }),
    );
  }
}
