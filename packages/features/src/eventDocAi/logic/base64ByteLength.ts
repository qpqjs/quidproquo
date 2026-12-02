/** How many bytes a base64 text holds, worked out from its length without decoding it. */
export const base64ByteLength = (base64Data: string): number => {
  const padding = base64Data.endsWith('==') ? 2 : base64Data.endsWith('=') ? 1 : 0;

  return Math.max(0, Math.floor((base64Data.length * 3) / 4) - padding);
};
