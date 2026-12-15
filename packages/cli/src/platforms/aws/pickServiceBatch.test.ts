import { describe, expect, it } from 'vitest';

import { pickServiceBatch } from './pickServiceBatch';

describe('pickServiceBatch', () => {
  const services = ['e', 'a', 'd', 'b', 'c'];

  it('deals the sorted names round robin, whatever order they came in', () => {
    expect(pickServiceBatch(services, 2, 1)).toEqual(['a', 'c', 'e']);
    expect(pickServiceBatch(services, 2, 2)).toEqual(['b', 'd']);
    expect(pickServiceBatch([...services].reverse(), 2, 1)).toEqual(['a', 'c', 'e']);
  });

  it('covers every service exactly once across the batches', () => {
    const all = [1, 2, 3].flatMap((batch) => pickServiceBatch(services, 3, batch));
    expect(all.sort()).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('is everything for one batch', () => {
    expect(pickServiceBatch(services, 1, 1)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('refuses a batch out of range', () => {
    expect(() => pickServiceBatch(services, 2, 3)).toThrow('--batch 3 is out of range');
  });
});
