const { withAndroidStyles } = require('@expo/config-plugins');

// The app draws edge-to-edge; opaque or contrast-scrimmed system bars would hide full-screen overlays (guide dim).
const THEME_ITEMS = {
  'android:windowBackground': '#F7F6F2',
  'android:statusBarColor': '@android:color/transparent',
  'android:navigationBarColor': '@android:color/transparent',
  'android:enforceStatusBarContrast': 'false',
  'android:enforceNavigationBarContrast': 'false',
};

module.exports = function withAndroidWindowBackground(config) {
  return withAndroidStyles(config, (mod) => {
    const styles = mod.modResults.resources.style;

    // Find AppTheme or the main theme
    const appTheme = styles.find(
      (s) => s.$.name === 'AppTheme' || s.$.name === 'Theme.App',
    );

    if (appTheme) {
      if (!appTheme.item) appTheme.item = [];

      // Replace any existing values for the keys this plugin owns.
      appTheme.item = appTheme.item.filter((i) => !(i.$.name in THEME_ITEMS));

      for (const [name, value] of Object.entries(THEME_ITEMS)) {
        const item = { $: { name }, _: value };
        // The contrast flags only exist from API 29.
        if (name.startsWith('android:enforce')) {
          item.$['tools:targetApi'] = '29';
        }
        appTheme.item.push(item);
      }
    }

    return mod;
  });
};
