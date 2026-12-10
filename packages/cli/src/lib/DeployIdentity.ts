/**
 * The values a deploy pipeline needs to sign in to a deployment's platform, by name
 * (`region`, `deploy-role-arn`). Each platform chooses its own names; they are stable, since
 * pipelines read them.
 */
export type DeployIdentity = Record<string, string>;
