/**
 * One line of a page's text and where it sits on the page. The box is in fractions of the page, from 0 to 1, with
 * x and y the box's top left corner measured from the page's top left. So a box means the same at any zoom, and
 * multiplying by a drawn page's size gives where to draw it.
 */
export type FileTextLine = {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
};
