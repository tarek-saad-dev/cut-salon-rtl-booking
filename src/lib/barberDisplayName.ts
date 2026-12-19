/**
 * Customer-facing barber name. Casher sometimes stores separators in names
 * (e.g. "محمد.شعبان"); show them as a space ("محمد شعبان").
 */
export function barberDisplayName(value: string | null | undefined): string | null {
  const cleaned = (value ?? "").replace(/[._]+/g, " ").replace(/\s+/g, " ").trim();
  return cleaned || null;
}
