import legalEn from '../../locales/en/legal.json';
import legalTl from '../../locales/tl/legal.json';
import { LEGAL_DOCS, legalDocKeys } from '@/components/settings/legal/legalDocs';

const keys = (o: Record<string, string>) => Object.keys(o).sort();

describe('legal locales', () => {
  it('en and tl define the same keys', () => {
    expect(keys(legalTl)).toEqual(keys(legalEn));
  });

  it('every doc key exists in en and tl', () => {
    const needed = LEGAL_DOCS.flatMap(legalDocKeys);
    for (const k of needed) {
      expect(legalEn).toHaveProperty(k);
      expect(legalTl).toHaveProperty(k);
    }
  });

  it('en and tl use the same interpolation variables', () => {
    const vars = (s = '') => (s.match(/{{\w+}}/g) ?? []).sort();
    const en: Record<string, string> = legalEn;
    const tl: Record<string, string> = legalTl;
    for (const k of Object.keys(en)) {
      expect(vars(tl[k])).toEqual(vars(en[k]));
    }
  });
});
