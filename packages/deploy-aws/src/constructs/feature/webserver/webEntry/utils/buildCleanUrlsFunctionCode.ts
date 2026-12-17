import { resolveCleanUrlPath } from '@qpqjs/webserver';

/**
 * The source of the CloudFront Function (cloudfront-js-2.0, viewer request) behind a web entry with clean urls.
 * It embeds `resolveCleanUrlPath` as written, so the edge and the dev server share one rule. A redirect only
 * happens for a request with no query string: the function is not told how query values are encoded, so a
 * request that has one is answered from its file instead of risking a changed query on the way.
 */
export const buildCleanUrlsFunctionCode = (): string => `${resolveCleanUrlPath.toString()}

function handler(event) {
  var request = event.request;
  var path = resolveCleanUrlPath(request.uri);

  if (path.redirect !== null && Object.keys(request.querystring).length === 0) {
    return {
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: { location: { value: path.redirect } },
    };
  }

  request.uri = path.uri;
  return request;
}
`;
