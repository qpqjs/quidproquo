import { afterEach, describe, expect, it, vi } from 'vitest';

import { createAlternateScreen } from './alternateScreen';

/** A stand-in output stream that records what is written to it. */
const createStream = () => {
  const writes: string[] = [];
  return { writes, stream: { write: (text: string) => writes.push(text) } as unknown as NodeJS.WriteStream };
};

const ENTER = '\x1b[?1049h';
const LEAVE = '\x1b[?25h\x1b[?1049l';

describe('createAlternateScreen', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens on the first draw, redraws after, and leaves once', () => {
    const { writes, stream } = createStream();
    const screen = createAlternateScreen(stream);

    screen.draw('one');
    screen.draw('two');
    screen.close();
    screen.close();

    expect(writes.filter((text) => text === ENTER)).toHaveLength(1);
    expect(writes.filter((text) => text === LEAVE)).toHaveLength(1);
    expect(writes[writes.length - 2]).toContain('two');
  });

  it('never writes anything when it was never drawn', () => {
    const { writes, stream } = createStream();
    createAlternateScreen(stream).close();

    expect(writes).toEqual([]);
  });

  it('restores the terminal when the process exits while it is open', () => {
    const { writes, stream } = createStream();
    createAlternateScreen(stream).draw('one');

    process.emit('exit', 0);

    expect(writes[writes.length - 1]).toBe(LEAVE);
  });

  it('restores the terminal on SIGTERM, then exits with 143', () => {
    const exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
    const { writes, stream } = createStream();
    createAlternateScreen(stream).draw('one');

    process.emit('SIGTERM', 'SIGTERM');

    expect(writes[writes.length - 1]).toBe(LEAVE);
    expect(exit).toHaveBeenCalledWith(143);
  });

  it('stops listening once closed', () => {
    const before = process.listenerCount('SIGINT');
    const screen = createAlternateScreen(createStream().stream);

    screen.draw('one');
    expect(process.listenerCount('SIGINT')).toBe(before + 1);
    screen.close();
    expect(process.listenerCount('SIGINT')).toBe(before);
  });
});
