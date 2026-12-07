import { HTTPMethod, QPQConfig, QpqFunctionRuntimeAdvanced } from '@qpqjs/core';
import { RouteOptions } from '@qpqjs/webserver';

import { defineVersionedRoute } from '../../routes/defineVersionedRoute';
import { MAILBOX_DEFINITIONS_GLOBAL } from '../constants/MAILBOX_DEFINITIONS_GLOBAL';
import { MailboxDefinition } from '../models/MailboxDefinition';
import { MailboxesOptions } from '../types/MailboxesOptions';

/** The mailbox routes: list mailboxes, list messages, read one, mark read, delete, attachment link. All behind the route auth. */
export const defineMailboxRoutes = (
  mailboxes: MailboxDefinition[],
  { basePath = '/mailbox', routeAuthSettings, version }: Pick<MailboxesOptions, 'basePath' | 'routeAuthSettings' | 'version'>,
): QPQConfig => {
  const options: RouteOptions = { routeAuthSettings };

  const runtime = (functionName: string): QpqFunctionRuntimeAdvanced => ({
    basePath: __dirname,
    relativePath: `./controllers/${functionName}`,
    functionName,
    globals: { [MAILBOX_DEFINITIONS_GLOBAL]: mailboxes },
  });

  const route = (method: HTTPMethod, path: string, functionName: string): QPQConfig =>
    defineVersionedRoute(method, path, runtime(functionName), options, version);

  const messagePath = `${basePath}/{mailbox}/messages/{id}`;

  return [
    route('GET', basePath, 'listMailboxes'),
    route('GET', `${basePath}/{mailbox}/messages`, 'listMessages'),
    route('GET', messagePath, 'getMessage'),
    route('POST', `${messagePath}/read`, 'setRead'),
    route('DELETE', messagePath, 'remove'),
    route('GET', `${messagePath}/attachments/{index}`, 'attachment'),
  ];
};
