/**
 * The kinds of answer a tool gives. The value is carried on the answer itself and may be saved with a
 * conversation, so a member's value must never change.
 */
export enum AiToolResponseType {
  // Words for the model to read.
  Text = '@quidproquo-core/Ai/ToolResponse/Text',
  // An object or a list, handed to the model as its JSON.
  Object = '@quidproquo-core/Ai/ToolResponse/Object',
  // Files for the model to look at, each named by where it is on a storage drive.
  Media = '@quidproquo-core/Ai/ToolResponse/Media',
}
