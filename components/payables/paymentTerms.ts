/** Longest payment term a supplier form accepts, in days. */
export const MAX_TERMS_DAYS = 365;

/** Parses the terms field: blank or 0 means pay on delivery. */
export const parseTermsDays = (v: string): number | null => {
  const days = /^\d+$/.test(v.trim()) ? Number(v.trim()) : 0;
  return days > 0 ? days : null;
};

/** Terms are optional; when given they must be a whole number up to MAX_TERMS_DAYS. */
export const isValidTerms = (v: string) => {
  const trimmed = v.trim();
  return !trimmed || (/^\d+$/.test(trimmed) && Number(trimmed) <= MAX_TERMS_DAYS);
};
