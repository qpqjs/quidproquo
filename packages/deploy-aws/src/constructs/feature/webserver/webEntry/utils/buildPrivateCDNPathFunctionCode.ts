import { PrivateCDNStorageDriveLinkDoor } from '@qpqjs/config-aws';

/**
 * The source of the CloudFront Function (cloudfront-js-2.0, viewer request) on a private CDN web entry. A request
 * must come through one of the two doors: `/download/<key>` takes GET and HEAD, `/upload/<key>` takes PUT, and both
 * take the OPTIONS of a CORS preflight. The door is stripped so the bucket sees the real key. Anything else is
 * refused with a 403 before it reaches the bucket. CloudFront has already checked the link's signature by then.
 */
export const buildPrivateCDNPathFunctionCode = (): string => `var DOORS = {
  '/${PrivateCDNStorageDriveLinkDoor.Download}/': ['GET', 'HEAD', 'OPTIONS'],
  '/${PrivateCDNStorageDriveLinkDoor.Upload}/': ['PUT', 'OPTIONS'],
};

function handler(event) {
  var request = event.request;
  var doors = Object.keys(DOORS);

  for (var i = 0; i < doors.length; i++) {
    var door = doors[i];
    if (request.uri.indexOf(door) === 0 && request.uri.length > door.length) {
      if (DOORS[door].indexOf(request.method) === -1) {
        break;
      }
      request.uri = request.uri.substring(door.length - 1);
      return request;
    }
  }

  return { statusCode: 403, statusDescription: 'Forbidden' };
}
`;
