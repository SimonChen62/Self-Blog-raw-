const jwt = require('jsonwebtoken')
const { getPrivateKey } = require('./rsaControl')

module.exports = {
  async sendToken(user) {
    const privateKey = await getPrivateKey()
    const exp = Math.floor(Date.now() / 1000) + 24 * 3600 * 3

    return jwt.sign(
      { username: user.username, _id: String(user._id), exp },
      privateKey,
      { algorithm: 'RS256' }
    )
  }
}
