/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-10-07 17:42:04
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-19 01:17:41
 * @FilePath: \d28\expre-login\util\util.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const fs = require('fs');
const path = require('path');
const { NodeRSA } = require('node-rsa');
const { priKeyPath, pubKeyPath } = require('../../config');
// generateKeys()
function generateKeys() {
  const newkey = new NodeRSA({ b: 2048 });
  newkey.setOptions({ encryptionScheme: 'pkcs1' })
  let public_key = newkey.exportKey('pkcs1-public')//公钥,
  let private_key = newkey.exportKey('pkcs1-private') //私钥

  fs.writeFileSync(priKeyPath, private_key);
  fs.writeFileSync(pubKeyPath, public_key);


}

function encrypt(plain) {
  let public_key = fs.readFileSync(pubKeyPath, 'utf8');
  const nodersa = new NodeRSA(public_key);
  nodersa.setOptions({ encryptionScheme: 'pkcs1' });
  const encrypted = nodersa.encrypt(plain, 'base64');
  return encrypted;
}

function decrypt(cipher) {
  let private_key = fs.readFileSync(priKeyPath, 'utf8'); //私钥
  let prikey = new NodeRSA(private_key);
  prikey.setOptions({ encryptionScheme: 'pkcs1' });
  return prikey.decrypt(cipher, 'utf8')
}

//分页查询
async function pagination({ model, query = {}, options = {}, populate = [], size = 100, page = 1, dis = 8 }) {
  const [total, list] = await Promise.all([
    model.countDocuments(query),
    model.find(query)
      .sort({ _id: -1 })
      .select(options)
      .populate(populate)
      .skip((page - 1) * size)
      .limit(size)
      .exec()
  ])
  const pages = Math.ceil(total / size)
  const display = getDisplayPages(pages, dis, page)

  return {
    count: list.length,
    page,
    size,
    total,
    list,
    pages,
    display
  }
}

function getDisplayPages(totalPages, displaySize, currentPage) {
  if (totalPages === 0) return []

  const windowSize = Math.min(totalPages, displaySize)
  const left = Math.max(
    1,
    Math.min(currentPage - Math.floor(windowSize / 2), totalPages - windowSize + 1)
  )

  return Array.from({ length: windowSize }, (_, index) => left + index)
}


// 月份用 MM，分钟用 mm；数据库仍保存 Date，展示时才转成文字。
function formatDate(value, format = 'yyyy-MM-dd hh:mm:ss') {
  const date = new Date(value)
  const parts = {
    yyyy: date.getFullYear(),
    MM: date.getMonth() + 1,
    dd: date.getDate(),
    hh: date.getHours(),
    mm: date.getMinutes(),
    ss: date.getSeconds()
  }
  return format.replace(/yyyy|MM|dd|hh|mm|ss/g, token => String(parts[token]).padStart(2, '0'))
}

module.exports = {
  generateKeys,
  encrypt,
  decrypt,
  pagination,
  formatDate
};
