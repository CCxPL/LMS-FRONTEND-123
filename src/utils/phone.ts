/**
 * Sanitizes phone number input:
 * - Allows optional `+91` prefix followed by up to 10 digits (stripping leading `0`s after `+91`).
 * - Otherwise strips non-digits, removes leading `0`s, and limits to 10 digits.
 */
export const sanitizePhoneInput = (value: string): string => {
  const trimmed = value.trimStart();
  if (trimmed.startsWith('+')) {
    if (trimmed === '+' || trimmed === '+9') {
      return trimmed;
    }
    if (trimmed.startsWith('+91')) {
      const rest = trimmed.slice(3).replace(/\D/g, '').replace(/^0+/, '').slice(0, 10);
      return `+91${rest}`;
    }
    // Only +91 country code is supported; strip '+' and fall through to 10-digit handling
  }

  return trimmed.replace(/\D/g, '').replace(/^0+/, '').slice(0, 10);
};
