import {
  idsChanged,
  isValidEmail,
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
      }),
    ).toEqual({ name: 'Rep', contact: '', email: '', notes: '', terms: '15' });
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
