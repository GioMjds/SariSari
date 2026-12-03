import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'legal_consent_v1';

export interface LegalConsent {
	version: string;
	acceptedAt: string;
}

export const needsLegalConsent = (
	stored: LegalConsent | null,
	current: string
): boolean => stored?.version !== current;

export const loadLegalConsent = async (): Promise<LegalConsent | null> => {
	try {
		const raw = await AsyncStorage.getItem(KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw) as Partial<LegalConsent> | null;
		return typeof parsed?.version === 'string' &&
			typeof parsed.acceptedAt === 'string'
			? { version: parsed.version, acceptedAt: parsed.acceptedAt }
			: null;
	} catch (error) {
		console.warn('Failed to load legal consent', error);
		return null;
	}
};

export const saveLegalConsent = async (version: string): Promise<void> => {
	const consent: LegalConsent = {
		version,
		acceptedAt: new Date().toISOString(),
	};
	try {
		await AsyncStorage.setItem(KEY, JSON.stringify(consent));
	} catch (error) {
		console.warn('Failed to save legal consent', error);
		throw error;
	}
};
