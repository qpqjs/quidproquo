import { beforeEach, describe, expect, it, vi } from 'vitest';

import { formatMailboxAddresses } from './formatMailboxAddresses';
import { isMailboxSenderVerified } from './isMailboxSenderVerified';
import { deleteMailboxMessage, fetchMailboxAttachmentUrl, fetchMailboxMessage, fetchMailboxMessages, setMailboxMessageRead } from './mailboxApi';
import { toSandboxedHtmlDocument } from './toSandboxedHtmlDocument';

const apiRequestGet = vi.fn();
const apiRequestPost = vi.fn();
const apiRequestDelete = vi.fn();

// Only the network wrapper is replaced.
vi.mock('../../logic/platform/apiRequest', async (importOriginal: <T>() => Promise<T>) => ({
  ...(await importOriginal<object>()),
  apiRequestGet: (...args: unknown[]) => apiRequestGet(...args),
  apiRequestPost: (...args: unknown[]) => apiRequestPost(...args),
  apiRequestDelete: (...args: unknown[]) => apiRequestDelete(...args),
}));

describe('mailboxApi', () => {
  beforeEach(() => {
    apiRequestGet.mockReset().mockResolvedValue({ items: [], url: 'https://files.example/signed' });
    apiRequestPost.mockReset().mockResolvedValue({});
    apiRequestDelete.mockReset().mockResolvedValue({});
  });

  it('lists a mailbox, passing the page cursor on encoded', async () => {
    await fetchMailboxMessages('support', 'https://api', 'token');
    await fetchMailboxMessages('support', 'https://api', 'token', 'page 2');

    expect(apiRequestGet.mock.calls.map((call: unknown[]) => call[0])).toEqual([
      '/v1/mailbox/support/messages',
      '/v1/mailbox/support/messages?nextPageKey=page%202',
    ]);
  });

  // Security: an id is data from the server. It must never be able to change which route is called.
  it('encodes ids so a value can never change the route', async () => {
    await fetchMailboxMessage('support', '../../other?x=1', 'https://api');
    await setMailboxMessageRead('support', 'a/b', true, 'https://api');
    await deleteMailboxMessage('support', 'a/b', 'https://api');

    expect(apiRequestGet.mock.calls[0]![0]).toBe('/v1/mailbox/support/messages/..%2F..%2Fother%3Fx%3D1');
    expect(apiRequestPost.mock.calls[0]!.slice(0, 2)).toEqual(['/v1/mailbox/support/messages/a%2Fb/read', { read: true }]);
    expect(apiRequestDelete.mock.calls[0]![0]).toBe('/v1/mailbox/support/messages/a%2Fb');
  });

  it('returns the attachment link from the route', async () => {
    expect(await fetchMailboxAttachmentUrl('support', 'm1', 2, 'https://api')).toBe('https://files.example/signed');
    expect(apiRequestGet.mock.calls[0]![0]).toBe('/v1/mailbox/support/messages/m1/attachments/2');
  });
});

describe('toSandboxedHtmlDocument', () => {
  // Security: the policy has to come before the message so it governs everything in it.
  it('puts a policy that blocks scripts, images and form posts ahead of the message', () => {
    const html = '<img src="https://tracker.example/p.gif"><script>alert(1)</script>';
    const document = toSandboxedHtmlDocument(html);

    expect(document.indexOf('Content-Security-Policy')).toBeLessThan(document.indexOf(html));
    expect(document).toContain("default-src 'none'");
    expect(document).toContain("form-action 'none'");
    expect(document).not.toContain('script-src');
    expect(document).not.toContain('img-src');
  });
});

describe('isMailboxSenderVerified', () => {
  it.each([
    [{ dmarc: 'pass' }, true],
    [{ dmarc: 'pass', spf: 'fail' }, true],
    [{ spf: 'pass', dkim: 'pass' }, true],
    [{ dmarc: 'fail', spf: 'pass', dkim: 'pass' }, false],
    [{ spf: 'pass' }, false],
    [{ dkim: 'pass' }, false],
    [{ spf: 'softfail', dkim: 'pass' }, false],
    [{}, false],
  ] as [Record<string, string>, boolean][])('%j is verified: %s', (authentication: Record<string, string>, expected: boolean) => {
    expect(isMailboxSenderVerified(authentication)).toBe(expected);
  });
});

describe('formatMailboxAddresses', () => {
  it('shows a name with its address, and a bare address alone', () => {
    expect(formatMailboxAddresses([{ name: 'Ada', address: 'ada@example.org' }, { address: 'bob@example.org' }])).toBe(
      'Ada <ada@example.org>, bob@example.org',
    );
  });
});
