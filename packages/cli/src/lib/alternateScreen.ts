/** Switches the terminal to its alternate screen (the one full screen tools such as `less` use) and clears it. */
const ENTER = '\x1b[?1049h';
/** Switches back to the normal screen, which comes back exactly as it was, and shows the cursor again. */
const LEAVE = '\x1b[?25h\x1b[?1049l';
/** Clears the screen and puts the cursor top left. */
const CLEAR = '\x1b[2J\x1b[H';

/** Exit codes for a run stopped by a signal while the screen was open: 128 plus the signal number. */
const SIGNAL_EXIT_CODES: Record<'SIGINT' | 'SIGTERM', number> = { SIGINT: 130, SIGTERM: 143 };

/** A full screen view that leaves the terminal as it found it. */
export type AlternateScreen = {
  /** Clears the screen and writes `text` at the top, opening the screen first if it is not open yet. */
  draw: (text: string) => void;
  /** Goes back to the normal screen. Safe to call when it was never opened, and more than once. */
  close: () => void;
};

/**
 * A full screen view over `stream`. While it is open, the process leaving in any way (normal exit, a thrown error
 * that ends it, SIGINT or SIGTERM) switches back to the normal screen first, so the terminal is never left blank.
 */
export const createAlternateScreen = (stream: NodeJS.WriteStream = process.stdout): AlternateScreen => {
  let open = false;

  const close = (): void => {
    if (!open) {
      return;
    }
    open = false;
    stream.write(LEAVE);
    process.off('exit', close);
    process.off('SIGINT', onSigint);
    process.off('SIGTERM', onSigterm);
  };

  const exitOnSignal = (signal: 'SIGINT' | 'SIGTERM'): void => {
    close();
    process.exit(SIGNAL_EXIT_CODES[signal]);
  };
  const onSigint = (): void => exitOnSignal('SIGINT');
  const onSigterm = (): void => exitOnSignal('SIGTERM');

  const draw = (text: string): void => {
    if (!open) {
      open = true;
      stream.write(ENTER);
      process.on('exit', close);
      process.on('SIGINT', onSigint);
      process.on('SIGTERM', onSigterm);
    }
    stream.write(`${CLEAR}${text}\n`);
  };

  return { draw, close };
};
