const { createProxyMiddleware } = require("http-proxy-middleware");
const config = require("../config/env");

module.exports = createProxyMiddleware({
  target: config.INTERVENTIONS_SERVICE_URL,
  changeOrigin: true,
  // Express toglie il prefisso montato ("/api/v1/interventions"), quindi riparto dall'URL
  // originale completo (query string compresa) e tolgo solo "/api/v1".
  pathRewrite: (path, req) => req.originalUrl.replace(/^\/api\/v1/, "")
});
