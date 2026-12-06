const NodeRSA = require('node-rsa');
const fs = require('fs');
const path = require('path');

// 确保 auth 目录存在
const authDir = path.join(__dirname, '../auth');
if (!fs.existsSync(authDir)) {
  fs.mkdirSync(authDir);
}

// 配置密钥文件路径
const config = {
  privateKeyPath: path.join(__dirname, '../auth/rsa_private.key'),
  publicKeyPath: path.join(__dirname, '../auth/rsa_public.key')
};

function generateKey() {
  const newkey = new NodeRSA({ b: 2048 });
  // newkey.setOptions({ encryptionScheme: 'pkcs1' })
  let public_key = newkey.exportKey('pkcs1-public');//公钥
  let private_key = newkey.exportKey('pkcs1-private') //私钥

  fs.writeFileSync(config.privateKeyPath, private_key);
  fs.writeFileSync(config.publicKeyPath, public_key);
  
  console.log('RSA密钥对生成成功');
}

function encrypt(plain) {
  let public_key = fs.readFileSync(config.publicKeyPath, 'utf8');
  const nodersa = new NodeRSA(public_key);
  // nodersa.setOptions({ encryptionScheme: 'pkcs1' });
  const encrypted = nodersa.encrypt(plain, 'base64');
  return encrypted;
}

function decrypt(cipher) {
  let private_key = fs.readFileSync(config.privateKeyPath, 'utf8'); //私钥
  let prikey = new NodeRSA(private_key);
  // prikey.setOptions({ encryptionScheme: 'pkcs1' });
  return prikey.decrypt(cipher, 'utf8');
}

// 如果密钥不存在，则生成新的密钥对
if (!fs.existsSync(config.privateKeyPath) || !fs.existsSync(config.publicKeyPath)) {
  generateKey();
}

module.exports = {
  generateKey,
  encrypt,
  decrypt,
  publicKeyPath: config.publicKeyPath,
  privateKeyPath: config.privateKeyPath
};