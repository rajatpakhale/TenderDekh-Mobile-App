// Metro config. Default Expo setup; the only addition is for the static artifact demo
// (scripts/build-mobile-demo.mjs sets TD_DEMO=1): src/api.ts is swapped for the in-browser mock API.
// The real app never sets TD_DEMO, so it always talks to the REST API.
const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (process.env.TD_DEMO === '1') {
  const realApi = path.join(__dirname, 'src', 'api.ts');
  const mockApi = path.join(__dirname, 'demo', 'mock-api.ts');
  config.resolver.resolveRequest = (context, moduleName, platform) => {
    const res = context.resolveRequest(context, moduleName, platform);
    return res.type === 'sourceFile' && res.filePath === realApi ? { type: 'sourceFile', filePath: mockApi } : res;
  };
}

module.exports = config;
