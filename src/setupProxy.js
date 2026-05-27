const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  app.use(
    '/models',
    createProxyMiddleware({
      target: 'https://router.huggingface.co/hf-inference',
      changeOrigin: true,
      pathRewrite: {
        '^/models': '/models', // Keep the path as /models but prepend the target
      },
      onProxyRes: function (proxyRes, req, res) {
        // Log to terminal to verify it's working
        console.log('AI Proxy Forwarded:', req.url, '->', proxyRes.statusCode);
      },
      onError: function (err, req, res) {
        console.error('AI Proxy Error:', err);
      }
    })
  );
};
