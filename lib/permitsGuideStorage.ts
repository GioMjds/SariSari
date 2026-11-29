import AsyncStorage from '@react-native-async-storage/async-storage';

export const PERMITS_GUIDE_DISMISSED_KEY = 'permits_guide_dismissed_v1';

export const loadPermitsGuideDismissed = async (): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(PERMITS_GUIDE_DISMISSED_KEY)) === 'true';
  } catch (error) {
    console.warn('Failed to load permits guide flag', error);
    return false;
  }
};

export const setPermitsGuideDismissed = async (
  dismissed: boolean,
): Promise<void> => {
  try {
    if (dismissed) {
      await AsyncStorage.setItem(PERMITS_GUIDE_DISMISSED_KEY, 'true');
    } else {
      await AsyncStorage.removeItem(PERMITS_GUIDE_DISMISSED_KEY);
    }
  } catch (error) {
    console.warn('Failed to save permits guide flag', error);
  }
};
