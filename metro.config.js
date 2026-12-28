const { getDefaultConfig } = require('expo/metro-config');
const c = getDefaultConfig(__dirname);
// expo-sqlite's browser build ships a wasm file; only used when previewing screens in a browser.
c.resolver.assetExts.push('wasm');
module.exports = c;
