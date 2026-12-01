/** The tools every event doc AI chat is given for reading the files attached to it. The values are the names the model calls. */
export enum EventDocAiChatFileToolName {
  Grep = 'grep',
  ReadPages = 'readPages',
  ViewImage = 'viewImage',
  ViewPages = 'viewPages',
  ReadWholeFile = 'readWholeFile',
}
