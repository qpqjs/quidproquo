import { describe, expect, it } from 'vitest';

import { QPQWebServerConfigSettingType } from '../QPQConfig';
import { defineEmailReceivingDomain } from './emailReceivingDomain';

describe('defineEmailReceivingDomain', () => {
  it('defaults the subdomain to inbox', () => {
    expect(defineEmailReceivingDomain()).toEqual({
      configSettingType: QPQWebServerConfigSettingType.EmailReceivingDomain,
      uniqueKey: 'emailReceivingDomain',
      subdomain: 'inbox',
      receiveAtRoot: false,
    });
  });

  it('carries a custom subdomain', () => {
    expect(defineEmailReceivingDomain('mail').subdomain).toBe('mail');
  });

  it('receives at the site root only when asked', () => {
    expect(defineEmailReceivingDomain('inbox', { receiveAtRoot: true }).receiveAtRoot).toBe(true);
    expect(defineEmailReceivingDomain('inbox', {}).receiveAtRoot).toBe(false);
  });
});
