import { StorySession, StorySessionUpdater } from '@qpqjs/core';

import { WorkOsUserDirectoryQPQConfigSetting } from '../../../config/settings/workOsUserDirectory/types';

/** What a WorkOS processor gets besides its payload. */
export type WorkOsProcessorContext = {
  userDirectory: WorkOsUserDirectoryQPQConfigSetting;
  session: StorySession;
  updateSession: StorySessionUpdater;

  /** Reads the directory's API key. Only call it when the request to WorkOS needs the key, and inside a `try`: it throws when the secret cannot be read. */
  getApiKey: () => Promise<string>;
};
