import type { Supplier } from '@/types/suppliers.types';

export const VISIT_REMINDER_TYPE = 'supplier_visit';
export const VISIT_CHANNEL = 'supplier-visit-channel';

/** Local hour of day, on the day before the visit, the reminder fires. */
const REMINDER_HOUR = 18;
const HORIZON_DAYS = 14;
/** iOS keeps at most 64 pending local notifications; permits need a few too. */
const MAX_REMINDERS = 40;

export type VisitReminder = {
  identifier: string;
  date: Date;
  supplierId: string;
  supplierName: string;
};

/**
 * One reminder per supplier visit in the next 14 days, at 18:00 the day before.
 * Reminders already in the past are skipped and the nearest 40 are kept.
 */
export function buildVisitReminders(
  suppliers: Pick<Supplier, 'id' | 'name' | 'visitDays'>[],
  now: Date = new Date(),
): VisitReminder[] {
  const out: VisitReminder[] = [];
  for (let offset = 1; offset <= HORIZON_DAYS; offset++) {
    const visit = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const date = new Date(
      visit.getFullYear(),
      visit.getMonth(),
      visit.getDate() - 1,
      REMINDER_HOUR,
    );
    if (date.getTime() <= now.getTime()) continue;
    for (const s of suppliers) {
      if (((s.visitDays ?? 0) >> visit.getDay()) & 1) {
        out.push({
          identifier: `visit-${s.id}-${visit.getTime()}`,
          date,
          supplierId: s.id,
          supplierName: s.name,
        });
      }
    }
  }
  return out.slice(0, MAX_REMINDERS);
}
