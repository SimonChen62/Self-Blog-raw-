const path = require('path')

module.exports = {
  host: '127.0.0.1',
  root: __dirname,
  port: 3000,
  pubKeyPath: path.join(__dirname, 'auth/public.cer'),
  priKeyPath: path.join(__dirname, 'auth/private.cer'),
  userPath: path.join(__dirname, 'user/user.json'),
  uploadPath: path.join(__dirname, 'uploads'),
  uploadURL: 'http://127.0.0.1:3000',
  maxFileSize: 102400
}  
