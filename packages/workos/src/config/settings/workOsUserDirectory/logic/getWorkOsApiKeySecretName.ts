/** The name of the secret that holds a user directory's WorkOS API key. */
export const getWorkOsApiKeySecretName = (userDirectoryName: string): string => `workos-${userDirectoryName}-api-key`;
