// Plugin de configuración: ajusta el proyecto Android para que yt-dlp/FFmpeg funcionen.
// - useLegacyPackaging: las librerías nativas deben extraerse a disco (Python las ejecuta).
// - abiFilters: solo procesadores ARM de teléfonos reales, para reducir el tamaño del APK.
// - requestLegacyExternalStorage: guardar en Android 10.
const {
  withAndroidManifest,
  withAppBuildGradle,
  withGradleProperties,
} = require('expo/config-plugins');

function setProp(props, key, value) {
  const existing = props.find((p) => p.type === 'property' && p.key === key);
  if (existing) existing.value = value;
  else props.push({ type: 'property', key, value });
}

const withYtdl = (config, { abis = ['arm64-v8a', 'armeabi-v7a'] } = {}) => {
  config = withGradleProperties(config, (cfg) => {
    setProp(cfg.modResults, 'expo.useLegacyPackaging', 'true');
    setProp(cfg.modResults, 'reactNativeArchitectures', abis.join(','));
    // R8/minify ofusca las clases de youtubedl-android (Jackson, commons-compress) y el motor no arranca
    setProp(cfg.modResults, 'android.enableMinifyInReleaseBuilds', 'false');
    setProp(cfg.modResults, 'android.enableShrinkResourcesInReleaseBuilds', 'false');
    return cfg;
  });

  config = withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (!src.includes('// create-ytdl:abi')) {
      const list = abis.map((a) => `"${a}"`).join(', ');
      src = src.replace(
        /defaultConfig\s*\{/,
        (m) => `${m}\n        // create-ytdl:abi\n        ndk { abiFilters ${list} }`,
      );
    }
    cfg.modResults.contents = src;
    return cfg;
  });

  config = withAndroidManifest(config, (cfg) => {
    const app = cfg.modResults.manifest.application?.[0];
    if (app) app.$['android:requestLegacyExternalStorage'] = 'true';
    return cfg;
  });

  return config;
};

module.exports = withYtdl;
