/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-18 20:34:28
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-25 14:34:09
 * @FilePath: \d32\expre-login\middleware\error.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const { maxFileSize } = require('../config')
const QUE_MAP = require('../plugins/QUE_MAP')

module.exports = function errorHandler(err, req, res, next) {
  let status = err.status || 500

  if (err.code === 'LIMIT_FILE_SIZE') {
    status = 422
    err.message = `文件大小不得超过 ${maxFileSize} bytes`
  }

  if (err.name === 'CastError') status = 400
  if (err.name === 'ValidationError') {
    status = 422
    err.message = Object.values(err.errors).map(error => error.message).join('，')
  }
  //数据库错误
  if (err.code === 11000) {
    status = 409
    const field = Object.keys(err.keyPattern || err.keyValue || {})[0]
    err.message = field ? `${QUE_MAP[field] || field}已存在` : '数据已存在'
  }
  if (status === 401) err.message = '登录凭证无效或已失效，请重新登录'

  if (status >= 500) console.error(err)

  return res.status(status).json({
    message: status >= 500 ? '服务器内部错误' : err.message
  })
}
