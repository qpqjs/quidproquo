/** A mailbox name is lower-case letters, digits and hyphens: it becomes part of resource names, file paths and route paths. */
export const isValidMailboxName = (name: string): boolean => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name);
