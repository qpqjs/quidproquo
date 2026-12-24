/** Hides most of an email address (`j***@e***`), in the shape other providers answer a delivery destination. */
export const maskEmail = (email: string): string => {
  const [local = '', domain = ''] = email.split('@');

  return `${local.charAt(0)}***@${domain.charAt(0)}***`;
};
