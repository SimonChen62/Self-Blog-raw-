const { expressjwt } = require('express-jwt')
const { getPublicKeySync } = require('../core/rsaControl')
const User = require('../models/User')

module.exports = expressjwt({
  secret: getPublicKeySync(),
  algorithms: ['RS256'],
  // express-jwt 8：返回 true 表示撤销凭证，不再放行。
  //校验成功, payload里的字段自动放到req.auth (req.auth._id)
  async isRevoked(req, token) {
    const user = await User.findById(token.payload._id)
    return !user
  }
})
