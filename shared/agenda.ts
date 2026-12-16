// A reserva usa horários do mesmo dia; não converte meia-noite para 00:00.
export function automaticEnd(start: string, duration: number): string {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !Number.isInteger(duration) || duration <= 0) return '';
  const [hours, minutes] = start.split(':').map(Number);
  const end = hours * 60 + minutes + duration;
  if (end >= 24 * 60) return '';
  return `${String(Math.floor(end / 60)).padStart(2, '0')}:${String(end % 60).padStart(2, '0')}`;
}

/**
 * Compares same-day, half-open time ranges: [start, end).
 * An appointment that starts when another one ends is therefore allowed.
 */
export function timeRangesOverlap(start: string, end: string, otherStart: string, otherEnd: string): boolean {
  const valid = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
  return valid(start) && valid(end) && valid(otherStart) && valid(otherEnd)
    && end > start && otherEnd > otherStart
    && start < otherEnd && end > otherStart;
}
