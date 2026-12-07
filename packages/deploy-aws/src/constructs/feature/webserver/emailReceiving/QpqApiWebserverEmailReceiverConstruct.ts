import { awsNamingUtils } from '@qpqjs/config-aws';
import { qpqCoreUtils } from '@qpqjs/core';
import { EmailReceiverQPQWebServerConfigSetting } from '@qpqjs/webserver';

import { aws_ses } from 'aws-cdk-lib';
import { Construct } from 'constructs';

import { QpqConstructBlock, QpqConstructBlockProps } from '../../../base/QpqConstructBlock';
import { resolveEmailReceiverRecipients } from './resolveEmailReceiverRecipients';

export type QpqApiWebserverEmailReceiverConstructProps = {
  emailReceiverConfig: EmailReceiverQPQWebServerConfigSetting;
} & QpqConstructBlockProps;

// The app's rule in the account's shared receipt rule set: mail to the receiving host of any
// root, and to the receiver's root addresses at the site root, lands in the receiver's own drive. The set is referenced by name (the account stack owns
// and activates it); the drive's bucket policy grants the write on the Inf stack, keyed to this
// rule (see QpqCoreStorageDriveConstruct's emailReceiptRuleNames prop).
export class QpqApiWebserverEmailReceiverConstruct extends QpqConstructBlock {
  constructor(scope: Construct, id: string, props: QpqApiWebserverEmailReceiverConstructProps) {
    super(scope, id, props);

    const { name, storageDriveName } = props.emailReceiverConfig;

    const recipients = resolveEmailReceiverRecipients(props.qpqConfig, props.emailReceiverConfig);
    if (recipients.length === 0) {
      throw new Error(
        `Email receiver "${name}" needs a receiving domain: this service must declare defineEmailReceivingDomain (the same one as the bootstrap config), as it does defineDns`,
      );
    }

    // defineEmailReceiver declares the drive beside the receiver, so it is always owned here.
    if (!qpqCoreUtils.getOwnedStorageDriveConfigs(props.qpqConfig).some((drive) => drive.storageDrive === storageDriveName)) {
      throw new Error(`Email receiver "${name}" has no storage drive "${storageDriveName}" in this service; declare it with defineEmailReceiver`);
    }

    new aws_ses.CfnReceiptRule(this, 'rule', {
      ruleSetName: awsNamingUtils.QPQ_EMAIL_RECEIPT_RULE_SET_NAME,
      rule: {
        name: awsNamingUtils.getEmailReceiptRuleName(name, props.qpqConfig),
        enabled: true,
        recipients,
        scanEnabled: true,
        tlsPolicy: 'Optional',
        actions: [{ s3Action: { bucketName: this.resourceName(storageDriveName) } }],
      },
    });
  }
}
