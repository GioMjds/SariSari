import { isValidTerms, parseTermsDays } from '@/components/payables/paymentTerms';
import {
  findPhoneDuplicate,
  idsChanged,
  isValidEmail,
  isValidPhone,
  supplierNameIssue,
  toSupplierFormValues,
} from '../supplierFormRules';

const suppliers = [
  { id: 'a', name: 'Coca-Cola Rep' },
  { id: 'b', name: 'Mang Jose' },
];

describe('supplierNameIssue', () => {
  it('flags a blank or whitespace name', () => {
    expect(supplierNameIssue('', suppliers)).toBe('blank');
    expect(supplierNameIssue('   ', suppliers)).toBe('blank');
  });

  it('flags a duplicate ignoring case and spaces', () => {
    expect(supplierNameIssue('  mang jose ', suppliers)).toBe('duplicate');
  });

  it('allows the supplier to keep its own name when editing', () => {
    expect(supplierNameIssue('Mang Jose', suppliers, 'b')).toBeNull();
    expect(supplierNameIssue('Mang Jose', suppliers, 'a')).toBe('duplicate');
  });

  it('accepts a new unique name', () => {
    expect(supplierNameIssue('Aling Nena', suppliers)).toBeNull();
  });
});

describe('idsChanged', () => {
  it('ignores order', () => {
    expect(idsChanged([1, 2], [2, 1])).toBe(false);
  });

  it('detects added or swapped ids', () => {
    expect(idsChanged([1], [1, 2])).toBe(true);
    expect(idsChanged([1, 3], [1, 2])).toBe(true);
  });
});

describe('toSupplierFormValues', () => {
  it('maps nulls to empty strings and terms to text', () => {
    expect(
      toSupplierFormValues({
        id: 'a',
        name: 'Rep',
        contact: null,
        email: null,
        notes: null,
        createdAt: 0,
        paymentTermsDays: 15,
        visitDays: 4,
      }),
    ).toEqual({ name: 'Rep', contact: '', email: '', notes: '', terms: '15', visitDays: 4 });
  });
});

describe('isValidEmail', () => {
  it('accepts blank and well-formed addresses', () => {
    expect(isValidEmail('')).toBe(true);
    expect(isValidEmail(' rep@coke.ph ')).toBe(true);
  });

  it('rejects addresses without @ or domain dot', () => {
    expect(isValidEmail('rep.coke.ph')).toBe(false);
    expect(isValidEmail('rep@coke')).toBe(false);
    expect(isValidEmail('rep @coke.ph')).toBe(false);
  });
});

describe('isValidPhone', () => {
  it('accepts blank, local, landline and international formats', () => {
    expect(isValidPhone('')).toBe(true);
    expect(isValidPhone('0917 123 4567')).toBe(true);
    expect(isValidPhone('+63 (917) 123-4567')).toBe(true);
    expect(isValidPhone('8123456')).toBe(true);
  });

  it('rejects letters, too few and too many digits', () => {
    expect(isValidPhone('0917abc4567')).toBe(false);
    expect(isValidPhone('123456')).toBe(false);
    expect(isValidPhone('1234567890123456')).toBe(false);
  });
});

describe('findPhoneDuplicate', () => {
  const list = [
    { id: 'a', name: 'Coke Rep', contact: '0917-123-4567' },
    { id: 'b', name: 'Mang Jose', contact: null },
  ];

  it('matches on digits only and returns the other supplier name', () => {
    expect(findPhoneDuplicate('0917 123 4567', list)).toBe('Coke Rep');
  });

  it('ignores the supplier being edited', () => {
    expect(findPhoneDuplicate('09171234567', list, 'a')).toBeNull();
  });

  it('does not warn for short or invalid input', () => {
    expect(findPhoneDuplicate('12345', list)).toBeNull();
    expect(findPhoneDuplicate('0917x234567', list)).toBeNull();
  });
});

describe('payment terms', () => {
  it('treats blank, text and 0 as pay on delivery', () => {
    expect(parseTermsDays('')).toBeNull();
    expect(parseTermsDays('0')).toBeNull();
    expect(parseTermsDays('abc')).toBeNull();
    expect(parseTermsDays(' 30 ')).toBe(30);
  });

  it('caps terms at 365 days', () => {
    expect(isValidTerms('')).toBe(true);
    expect(isValidTerms('365')).toBe(true);
    expect(isValidTerms('366')).toBe(false);
    expect(isValidTerms('999')).toBe(false);
  });
});
