// Everything Bedrock refuses in a document name. It takes letters, digits, spaces, hyphens, parentheses and square
// brackets, and no run of more than one space.
const REFUSED_CHARACTERS = /[^a-zA-Z0-9 ()[\]-]+/g;

const cleanName = (name: string): string => name.replace(REFUSED_CHARACTERS, ' ').replace(/\s+/g, ' ').trim();

/**
 * A file's name as Bedrock accepts it for a document, with its extension kept. Bedrock fails the whole request
 * over one refused character, and the provider library's own clean-up removes such a character without closing
 * the gap it leaves, so "A & B.pdf" reaches Bedrock as "A  B" and is refused for its double space. Each run of
 * refused characters becomes one space here, before the library sees the name. A name with nothing usable in it
 * comes back undefined, and the library then numbers the document itself.
 */
export const toBedrockDocumentName = (filename: string | undefined): string | undefined => {
  if (filename === undefined) {
    return undefined;
  }

  const dot = filename.lastIndexOf('.');
  const name = cleanName(dot > 0 ? filename.slice(0, dot) : filename);
  const extension = dot > 0 ? cleanName(filename.slice(dot + 1)).replace(/ /g, '') : '';

  if (!name) {
    return undefined;
  }

  return extension ? `${name}.${extension}` : name;
};
