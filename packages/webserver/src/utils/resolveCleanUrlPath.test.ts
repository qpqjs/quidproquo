import { describe, expect, it } from 'vitest';

import { resolveCleanUrlPath } from './resolveCleanUrlPath';

describe('resolveCleanUrlPath', () => {
  it('reads the html file for an address with no extension', () => {
    expect(resolveCleanUrlPath('/items')).toEqual({ redirect: null, uri: '/items.html' });
    expect(resolveCleanUrlPath('/items/stone')).toEqual({ redirect: null, uri: '/items/stone.html' });
  });

  it('reads the folder index for an address ending in a slash', () => {
    expect(resolveCleanUrlPath('/')).toEqual({ redirect: null, uri: '/index.html' });
    expect(resolveCleanUrlPath('/items/')).toEqual({ redirect: null, uri: '/items/index.html' });
  });

  it('redirects an address with the html file name to the clean one', () => {
    expect(resolveCleanUrlPath('/items/stone.html')).toEqual({ redirect: '/items/stone', uri: '/items/stone.html' });
    expect(resolveCleanUrlPath('/index.html')).toEqual({ redirect: '/', uri: '/index.html' });
    expect(resolveCleanUrlPath('/items/index.html')).toEqual({ redirect: '/items/', uri: '/items/index.html' });
  });

  it('leaves files with an extension alone', () => {
    expect(resolveCleanUrlPath('/assets/app.js')).toEqual({ redirect: null, uri: '/assets/app.js' });
    expect(resolveCleanUrlPath('/robots.txt')).toEqual({ redirect: null, uri: '/robots.txt' });
  });
});
