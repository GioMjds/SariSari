import AsyncStorage from '@react-native-async-storage/async-storage';
import { OnboardingProfile, OnboardingState } from '@/types/onboarding.types';
import { isFlowState, type OnboardingFlowState } from '@/lib/onboardingFlow';

const KEY = 'onboarding_state_v1';
// Mid-run progress lives apart from KEY, so the entry gate and owner auth never see a half-finished run.
const PROGRESS_KEY = 'onboarding_progress_v2';

export const loadOnboardingState = async (): Promise<OnboardingState | null> => {
	try {
		const raw = await AsyncStorage.getItem(KEY);
		if (!raw) return null;
		return JSON.parse(raw) as OnboardingState;
	} catch (error) {
		console.warn('Failed to load onboarding state', error);
		return null;
	}
};

export const saveOnboardingState = async (
	state: OnboardingState
): Promise<void> => {
	try {
		await AsyncStorage.setItem(KEY, JSON.stringify(state));
	} catch (error) {
		console.warn('Failed to save onboarding state', error);
		throw error;
	}
};

export const markOnboardingComplete = async (
	profile: OnboardingProfile
): Promise<void> => {
	const next: OnboardingState = {
		completed: true,
		profile,
		completedAt: new Date().toISOString(),
	};
	return saveOnboardingState(next);
};

export const clearOnboardingState = async (): Promise<void> => {
	try {
		await AsyncStorage.removeItem(KEY);
	} catch (error) {
		console.warn('Failed to clear onboarding state', error);
		throw error;
	}
};

export const loadOnboardingProgress =
	async (): Promise<OnboardingFlowState | null> => {
		try {
			const raw = await AsyncStorage.getItem(PROGRESS_KEY);
			if (!raw) return null;
			const parsed: unknown = JSON.parse(raw);
			// Old or damaged progress restarts the run instead of crashing the resume.
			return isFlowState(parsed) ? parsed : null;
		} catch (error) {
			console.warn('Failed to load onboarding progress', error);
			return null;
		}
	};

export const saveOnboardingProgress = async (
	state: OnboardingFlowState
): Promise<void> => {
	// A completed run is frozen; resuming one would leave the owner unable to finish.
	if (state.completed) return;
	try {
		await AsyncStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
	} catch (error) {
		// Losing one save only costs resume position, so the run keeps going.
		console.warn('Failed to save onboarding progress', error);
	}
};

export const clearOnboardingProgress = async (): Promise<void> => {
	try {
		await AsyncStorage.removeItem(PROGRESS_KEY);
	} catch (error) {
		console.warn('Failed to clear onboarding progress', error);
	}
};
