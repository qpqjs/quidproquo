/**
 * Where one line of a chat file sits: which file and page, the box around the line, and what the line says. The box
 * is in fractions of the page, from 0 to 1, with x and y its top left corner measured from the page's top left, so it
 * can be drawn over the page at any size.
 */
export type EventDocAiChatFileRegion = {
  fileId: string;
  // Counted from 1.
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
};
