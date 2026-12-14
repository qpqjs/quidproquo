import { describe, expect, it } from 'vitest';

import { QPQCoreConfigSettingType } from '../../QPQConfig';
import { defineUserDirectory } from './defineUserDirectory';
import { UserDirectoryMfaMode, UserDirectoryMfaSecondFactor } from './types';

describe('defineUserDirectory', () => {
  it('builds a UserDirectory setting with the given name and defaults', () => {
    expect(defineUserDirectory('Members', { legacyPreferredUsernameEmail: false })).toEqual({
      configSettingType: QPQCoreConfigSettingType.userDirectory,
      uniqueKey: 'Members',
      name: 'Members',
      phoneRequired: false,
      selfSignUpEnabled: false,
      legacyPreferredUsernameEmail: false,
      emailTemplates: {
        verifyEmail: undefined,
        resetPassword: undefined,
        resetPasswordAdmin: undefined,
      },
      emailSender: undefined,
      dnsRecord: undefined,
      customAuthRuntime: undefined,
      mfa: {
        mode: UserDirectoryMfaMode.off,
        secondFactors: [UserDirectoryMfaSecondFactor.totp],
      },
      owner: undefined,
    });
  });

  it('carries legacyPreferredUsernameEmail through as given', () => {
    expect(defineUserDirectory('Members', { legacyPreferredUsernameEmail: true }).legacyPreferredUsernameEmail).toBe(true);
  });

  it('defaults mfa to off with totp as the only second factor', () => {
    expect(defineUserDirectory('Members', { legacyPreferredUsernameEmail: false }).mfa).toEqual({
      mode: UserDirectoryMfaMode.off,
      secondFactors: [UserDirectoryMfaSecondFactor.totp],
    });
  });

  it('keeps the supplied mfa mode and falls back to totp when no second factors are given', () => {
    expect(defineUserDirectory('Members', { legacyPreferredUsernameEmail: false, mfa: { mode: UserDirectoryMfaMode.required } }).mfa).toEqual({
      mode: UserDirectoryMfaMode.required,
      secondFactors: [UserDirectoryMfaSecondFactor.totp],
    });
  });

  it('falls back to totp when an empty secondFactors list is given', () => {
    expect(
      defineUserDirectory('Members', { legacyPreferredUsernameEmail: false, mfa: { mode: UserDirectoryMfaMode.optional, secondFactors: [] } }).mfa
        .secondFactors,
    ).toEqual([UserDirectoryMfaSecondFactor.totp]);
  });

  it("keeps the function that sends the directory's emails", () => {
    expect(defineUserDirectory('Members', { legacyPreferredUsernameEmail: false, emailSender: '/ud/email::send' }).emailSender).toBe(
      '/ud/email::send',
    );
  });

  it('applies supplied account options', () => {
    const setting = defineUserDirectory('Members', { legacyPreferredUsernameEmail: false, phoneRequired: true, selfSignUpEnabled: true });

    expect(setting.phoneRequired).toBe(true);
    expect(setting.selfSignUpEnabled).toBe(true);
  });
});
