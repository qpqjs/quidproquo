import type { ReactNode } from 'react';

const INLINE_TOKEN = /(`[^`]+`|\*\*[^*]+\*\*)/g;

const renderInline = (text: string): ReactNode[] =>
  text.split(INLINE_TOKEN).map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }

    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }

    return part;
  });

/**
 * The small part of markdown the change records use: paragraphs, `code` and **bold**. The text is
 * loaded at run time, so it is only ever turned into text nodes and these two elements, never into html.
 */
export const MarkdownText = ({ text }: { text: string }): ReactNode =>
  text
    .split(/\n{2,}/)
    .filter((paragraph) => paragraph.trim() !== '')
    .map((paragraph, index) => <p key={index}>{renderInline(paragraph)}</p>);
