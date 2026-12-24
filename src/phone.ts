/** Returns `+998XXXXXXXXX`, or null when the text is not a full Uzbek number. */
export const normalizePhone = (raw: string): string | null => {
  if (/[^\d\s()+-]/.test(raw)) return null

  const digits = raw.replace(/\D/g, '')
  const local = digits.length === 12 && digits.startsWith('998') ? digits.slice(3) : digits

  return local.length === 9 ? `+998${local}` : null
}
