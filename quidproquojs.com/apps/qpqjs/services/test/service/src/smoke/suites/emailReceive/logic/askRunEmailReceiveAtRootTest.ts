import { SMOKE_PROBE_STORE } from '@qpqjs/constants';
import { askDnsResolveHosts, askEmailSendEmail, askKeyValueStoreDelete, AskResponse } from 'quidproquo';

import { askSmokeAssert } from '../../../harness/assert/askSmokeAssert';
import { askSmokePollForMarker } from '../../../harness/assert/askSmokePollForMarker';
import { SMOKE_EMAIL_ROOT_ADDRESS } from '../constants/SMOKE_EMAIL_ROOT_ADDRESS';
import { smokeEmailMarkerId } from './smokeEmailMarkerId';

/**
 * Inbound email at the site root: send to the one root address the smoke receiver names and
 * see it arrive, authenticated, through the same receiver. The address is fixed, so the run
 * is told apart by the subject, and a marker left by an earlier run is cleared first.
 * Deployed only, like the receiving domain test.
 */
export function* askRunEmailReceiveAtRootTest(runId: string): AskResponse<void> {
  const [siteHost] = yield* askDnsResolveHosts();

  const recipient = `${SMOKE_EMAIL_ROOT_ADDRESS}@${siteHost}`;
  const subject = `smoke root ${runId}`;
  const markerId = smokeEmailMarkerId(recipient);

  yield* askKeyValueStoreDelete(SMOKE_PROBE_STORE, markerId);

  yield* askEmailSendEmail({
    from: `smoke@${siteHost}`,
    to: [recipient],
    subject,
    bodyText: `smoke root probe ${runId}`,
  });

  const marker = yield* askSmokePollForMarker(markerId, 'the inbound email path at the site root', 45);

  yield* askSmokeAssert(marker.path === subject, `received subject [${marker.path}] did not match [${subject}]`);
  yield* askSmokeAssert(marker.authentication === 'pass/pass', `received message was not authenticated: spf/dkim [${marker.authentication}]`);
}
