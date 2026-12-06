const fs = require('node:fs')
const path = require('node:path')
const { priKeyPath, pubKeyPath } = require('../config')

// 密钥只在本地生成，重复执行不会替换已有密钥。
const hasPrivateKey = fs.existsSync(priKeyPath)
const hasPublicKey = fs.existsSync(pubKeyPath)

if (hasPrivateKey && hasPublicKey) {
  console.log('RSA 密钥已存在，保留现有文件。')
} else if (hasPrivateKey || hasPublicKey) {
  console.error('RSA 密钥文件不完整，请先恢复原来的密钥对；此命令不会覆盖已有文件。')
  process.exitCode = 1
} else {
  fs.mkdirSync(path.dirname(priKeyPath), { recursive: true })
  fs.mkdirSync(path.dirname(pubKeyPath), { recursive: true })
  require('../core/util/util').generateKeys()
  console.log('RSA 密钥已生成到 auth/，请勿提交 private.cer。')
}
