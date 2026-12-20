import type { ReactNode } from 'react';

const INLINE_TOKEN = /(`[^`]+`|\*\*[^*]+\*\*)/g;
const ORDERED_ITEM = /^\s*\d+\.\s+/;
const BULLET_ITEM = /^\s*[-*]\s+/;

type ListKind = 'ordered' | 'bullet';

type Block = { kind: 'paragraph'; lines: string[] } | { kind: ListKind; items: string[][] };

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

const listKindOf = (line: string): ListKind | null => {
  if (ORDERED_ITEM.test(line)) {
    return 'ordered';
  }
  return BULLET_ITEM.test(line) ? 'bullet' : null;
};

/**
 * Splits the text into paragraphs and lists. A blank line ends a block; a line starting `1.` or `-` starts a list item
 * (even straight after a paragraph line, the way the records are written); any other line carries on the block above.
 */
const toBlocks = (text: string): Block[] => {
  const blocks: Block[] = [];
  let current = null as Block | null;

  for (const line of text.split('\n')) {
    if (line.trim() === '') {
      current = null;
      continue;
    }

    const listKind = listKindOf(line);
    if (listKind) {
      const item = line.replace(listKind === 'ordered' ? ORDERED_ITEM : BULLET_ITEM, '');
      if (current?.kind === listKind) {
        current.items.push([item]);
      } else {
        current = { kind: listKind, items: [[item]] };
        blocks.push(current);
      }
      continue;
    }

    if (current?.kind === 'paragraph') {
      current.lines.push(line.trim());
    } else if (current) {
      current.items[current.items.length - 1].push(line.trim());
    } else {
      current = { kind: 'paragraph', lines: [line.trim()] };
      blocks.push(current);
    }
  }

  return blocks;
};

const renderBlock = (block: Block, index: number): ReactNode => {
  if (block.kind === 'paragraph') {
    return <p key={index}>{renderInline(block.lines.join(' '))}</p>;
  }

  const items = block.items.map((item, itemIndex) => <li key={itemIndex}>{renderInline(item.join(' '))}</li>);
  return block.kind === 'ordered' ? <ol key={index}>{items}</ol> : <ul key={index}>{items}</ul>;
};

/**
 * The small part of markdown the change records use: paragraphs, numbered and bulleted lists, `code` and **bold**.
 * The text is loaded at run time, so it is only ever turned into text nodes and these elements, never into html.
 */
export const MarkdownText = ({ text }: { text: string }): ReactNode => toBlocks(text).map(renderBlock);
