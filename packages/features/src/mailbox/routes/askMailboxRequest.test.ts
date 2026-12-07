import { ConfigActionType } from '@qpqjs/core';
import { runStory } from '@qpqjs/testing';

import { describe, expect, it } from 'vitest';

import { MailboxDefinition } from '../models/MailboxDefinition';
import { askMailboxRequest } from './askMailboxRequest';

const declared: MailboxDefinition[] = [{ name: 'support', rootAddresses: ['support'] }];

const run = (name: string) => runStory(askMailboxRequest(name), { [ConfigActionType.GetGlobal]: declared });

describe('askMailboxRequest', () => {
  it('returns the declared mailbox the path names', () => {
    expect(run('support')).toEqual(declared[0]);
  });

  // Security: a path can only ever read under a mailbox name that was declared.
  it.each(['sales', '', '../support', 'Support'])('refuses the undeclared name "%s"', (name: string) => {
    expect(() => run(name)).toThrow(/No such mailbox/);
  });
});
