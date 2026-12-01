import { describe, expect, it } from 'vitest';

import { toBedrockDocumentName } from './toBedrockDocumentName';

describe('toBedrockDocumentName', () => {
  it('keeps a name Bedrock already accepts', () => {
    expect(toBedrockDocumentName('report-2024 (final) [v2].pdf')).toBe('report-2024 (final) [v2].pdf');
  });

  it('turns a refused character between two spaces into a single space', () => {
    expect(toBedrockDocumentName('Assets & Liabilities - J Smith.pdf')).toBe('Assets Liabilities - J Smith.pdf');
  });

  it('turns each run of refused characters into one space', () => {
    expect(toBedrockDocumentName('q3_summary,,final!.pdf')).toBe('q3 summary final.pdf');
    expect(toBedrockDocumentName('notes.v2.txt')).toBe('notes v2.txt');
  });

  it('closes up runs of spaces and trims the ends', () => {
    expect(toBedrockDocumentName('  a   b  .pdf')).toBe('a b.pdf');
  });

  it('keeps a name with no extension', () => {
    expect(toBedrockDocumentName('read me')).toBe('read me');
    expect(toBedrockDocumentName('.env')).toBe('env');
  });

  it('answers undefined for a name with nothing usable in it, or no name at all', () => {
    expect(toBedrockDocumentName('___.pdf')).toBeUndefined();
    expect(toBedrockDocumentName('')).toBeUndefined();
    expect(toBedrockDocumentName(undefined)).toBeUndefined();
  });
});
