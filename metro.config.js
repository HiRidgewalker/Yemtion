const http = require("http");
const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");

// Expo's dev server writes the HTML document before Metro middleware runs.
// SQLite on web needs these headers on that document so SharedArrayBuffer exists.
const originalEnd = http.ServerResponse.prototype.end;
http.ServerResponse.prototype.end = function endWithIsolationHeaders(...args) {
  if (!this.headersSent) {
    this.setHeader("Cross-Origin-Embedder-Policy", "credentialless");
    this.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  }
  return originalEnd.apply(this, args);
};

const config = getDefaultConfig(__dirname);
if (!config.resolver.assetExts.includes("wasm")) {
  config.resolver.assetExts.push("wasm");
}

const uniwindConfig = withUniwindConfig(config, {
  cssEntryFile: "./src/global.css",
});

const enhanceMiddleware = uniwindConfig.server.enhanceMiddleware;
uniwindConfig.server.enhanceMiddleware = (middleware, metroServer) => {
  const enhancedMiddleware = enhanceMiddleware ? enhanceMiddleware(middleware, metroServer) : middleware;
  return (req, res, next) => {
    res.setHeader("Cross-Origin-Embedder-Policy", "credentialless");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    return enhancedMiddleware(req, res, next);
  };
};

module.exports = uniwindConfig;
