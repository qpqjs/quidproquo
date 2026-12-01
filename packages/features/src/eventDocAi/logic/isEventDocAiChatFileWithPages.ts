/** Whether a chat file is one whose text is read page by page. An image has no pages: it is looked at instead. */
export const isEventDocAiChatFileWithPages = (mediaType: string): boolean => !mediaType.startsWith('image/');
