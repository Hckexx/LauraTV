/**
 * Expo config plugin: lets the main Android activity enter picture-in-picture.
 * Adds android:supportsPictureInPicture and the config changes PiP needs. Leaves everything else alone.
 */
const { withAndroidManifest } = require('expo/config-plugins');

const NEEDED = ['screenSize', 'smallestScreenSize', 'screenLayout', 'orientation'];

module.exports = function withPip(config) {
  return withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    const activity = app?.activity?.find((a) => a.$['android:name'] === '.MainActivity');
    if (!activity) return cfg;
    activity.$['android:supportsPictureInPicture'] = 'true';
    const current = (activity.$['android:configChanges'] || '').split('|').filter(Boolean);
    for (const item of NEEDED) if (!current.includes(item)) current.push(item);
    activity.$['android:configChanges'] = current.join('|');
    return cfg;
  });
};
