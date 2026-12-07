// Presentation only: never alter catalog IDs, prices or branch availability.
type NamedService = { nameAr?: string | null; nameEn?: string | null };
const names = (row: NamedService) => [row.nameAr, row.nameEn].filter(v => typeof v === "string").join(" ").toLowerCase();
export function isProteinService(row: NamedService): boolean {
  return /protein|بروتين/i.test(names(row));
}
export function proteinType(value: string): number {
  const normalized = value.toLowerCase();
  if (/(argan|أرغان|ارجان|أرجان)/.test(normalized) && /onyx|أونيكس|اونكس|اونيكس|أونكس/.test(normalized)) return 0;
  if (/(caviar|كافيار)/.test(normalized) && /onyx|أونيكس|اونكس|اونيكس|أونكس/.test(normalized)) return 1;
  if (/organic|أورجانيك|اورجانيك|عضوي/.test(normalized)) return 2;
  return 3;
}
export function proteinLength(value: string): number {
  const normalized = value.toLowerCase();
  if (/short|قصير/.test(normalized)) return 0;
  if (/medium|متوسط|وسط/.test(normalized)) return 1;
  if (/long|طويل/.test(normalized)) return 2;
  return 3;
}
export function orderProteinRows<T extends NamedService>(rows: readonly T[]): T[] {
  // Keep non-protein rows in their original slots and preserve stable order for ties.
  const proteins = rows.filter(isProteinService).map((row, index) => ({
    row, index, type: proteinType(names(row)), length: proteinLength(names(row)),
  })).sort((a, b) => a.type - b.type || a.length - b.length || a.index - b.index);
  let next = 0;
  return rows.map(row => isProteinService(row) ? proteins[next++].row : row);
}
