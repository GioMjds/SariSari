import AsyncStorage from '@react-native-async-storage/async-storage';
import { GUIDES, type GuideId } from './registry';

export const guideStorageKey = (id: GuideId, version: number): string =>
  `guide:${id}:v${version}`;

/**
 * Fails closed: if storage is broken we report "seen" so the user is never nagged
 * with a guide on every launch.
 */
export async function hasSeenGuide(id: GuideId): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(
      guideStorageKey(id, GUIDES[id].version),
    );
    return value === 'done';
  } catch {
    return true;
  }
}

export async function markGuideSeen(id: GuideId): Promise<void> {
  try {
    await AsyncStorage.setItem(guideStorageKey(id, GUIDES[id].version), 'done');
  } catch {
    console.error('Failed to mark guide seen', id);
    // Ignore
  }
}

/** Dev/testing helper, and for a future "Reset tutorials" setting. */
export async function resetGuide(id: GuideId): Promise<void> {
  try {
    await AsyncStorage.removeItem(guideStorageKey(id, GUIDES[id].version));
  } catch {
    console.error('Failed to reset guide', id);
    // Ignore
  }
}
