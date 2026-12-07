// Nothing loads and nothing runs: no scripts, no images, no fonts, no frames, no form posts.
// Inline styles only, so the message keeps its layout without fetching anything.
const CONTENT_SECURITY_POLICY = "default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'";

/**
 * Wraps a stranger's HTML for display inside a sandboxed frame. The policy goes first so it
 * applies to everything after it: the message cannot run a script, load a tracking image or
 * post a form. The frame's own `sandbox` attribute is the main guard; this is the second one,
 * and it is what stops remote content.
 */
export const toSandboxedHtmlDocument = (html: string): string =>
  `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}"><base target="_blank"></head><body>${html}</body></html>`;
