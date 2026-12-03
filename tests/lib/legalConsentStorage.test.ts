import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  loadLegalConsent,
  needsLegalConsent,
  saveLegalConsent,
} from '@/lib/legalConsentStorage';

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('legal consent storage', () => {
  it('round trips the accepted version', async () => {
    await saveLegalConsent('2026-12-01');
    const stored = await loadLegalConsent();
    expect(stored?.version).toBe('2026-12-01');
    expect(Number.isNaN(Date.parse(stored!.acceptedAt))).toBe(false);
  });

  it('returns null when nothing is stored or the data is damaged', async () => {
    expect(await loadLegalConsent()).toBeNull();
    await AsyncStorage.setItem('legal_consent_v1', '{not json');
    expect(await loadLegalConsent()).toBeNull();
    await AsyncStorage.setItem('legal_consent_v1', '{"version":5}');
    expect(await loadLegalConsent()).toBeNull();
  });

  it('asks again only when there is no consent or the version changed', async () => {
    expect(needsLegalConsent(null, '2026-12-01')).toBe(true);
    await saveLegalConsent('2026-01-01');
    expect(needsLegalConsent(await loadLegalConsent(), '2026-12-01')).toBe(true);
    await saveLegalConsent('2026-12-01');
    expect(needsLegalConsent(await loadLegalConsent(), '2026-12-01')).toBe(false);
  });
});
