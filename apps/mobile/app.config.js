// Reads app.json. For the static artifact demo (TD_DEMO=1) routes are bundled together, so the
// export is a single script that can be inlined into one HTML page.
module.exports = ({ config }) => {
  if (process.env.TD_DEMO !== '1') return config;
  return {
    ...config,
    plugins: config.plugins.map((p) => (p === 'expo-router' ? ['expo-router', { asyncRoutes: { web: false, default: false } }] : p)),
  };
};
