import { WorkOsErrorBody } from '../types';

/**
 * A request WorkOS refused. `code` is WorkOS's own error code when it sent one, and `name` carries the HTTP
 * status (`WorkOsHttp429`), so an error map can match on either. WorkOS's message is left out: it can quote the request.
 */
export class WorkOsApiError extends Error {
  readonly code?: string;

  /** WorkOS's answer. A private field, so it is never printed with the error: it can hold tokens. */
  readonly #body: WorkOsErrorBody;

  constructor(status: number, body: WorkOsErrorBody = {}) {
    const code = body.code ?? body.error;

    super(`WorkOS answered ${status}${code ? ` (${code})` : ''}`);
    this.name = `WorkOsHttp${status}`;
    this.code = code;
    this.#body = body;
  }

  /** Reads WorkOS's answer, for a refusal that says how to carry on. */
  getBody(): WorkOsErrorBody {
    return this.#body;
  }
}
