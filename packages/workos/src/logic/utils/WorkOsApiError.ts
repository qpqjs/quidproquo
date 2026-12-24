/**
 * A request WorkOS refused. `code` is WorkOS's own error code when it sent one, and `name` carries the HTTP
 * status (`WorkOsHttp429`), so an error map can match on either. WorkOS's message is left out: it can quote the request.
 */
export class WorkOsApiError extends Error {
  readonly code?: string;

  constructor(status: number, code?: string) {
    super(`WorkOS answered ${status}${code ? ` (${code})` : ''}`);
    this.name = `WorkOsHttp${status}`;
    this.code = code;
  }
}
