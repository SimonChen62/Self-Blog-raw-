const authenticate = require('./authenticate')

// 默认验证 JWT，下面列出的路径和请求方法允许游客访问。
module.exports = authenticate.unless({
  path: [
    { url: /^\/admin\/(?:login|register)\/?$/, methods: ['POST'] },
    { url: /^\/(?:keys|getpublickey)\/?$/i, methods: ['GET', 'POST'] },
    { url: /^\/api\/rest\/(?:articles|columns|comments|keys)(?:\/[^/]+)?\/?$/, methods: ['GET'] },
    { url: /^\/(?:articles\/)?search\/?$/, methods: ['GET'] },
    { url: /^\/(?:articles\/)?likes\/[^/]+\/?$/, methods: ['POST'] }
  ]
})
