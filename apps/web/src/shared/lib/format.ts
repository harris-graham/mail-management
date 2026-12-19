const longDate = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const longDateTime = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** `2026-03-12` -> `12 mars 2026`. Parsed as a calendar date, so no time-zone shift. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const [year, month, day] = iso.split('-').map(Number);
  if (!year || !month || !day) return iso;
  return longDate.format(new Date(year, month - 1, day));
}

export const formatNow = (): string => longDateTime.format(new Date());

/** Today as `YYYY-MM-DD` in local time. */
export function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** `2026-03` -> `03/2026` for chart labels. */
export function formatMonth(key: string): string {
  const [year, month] = key.split('-');
  return `${month}/${year}`;
}
