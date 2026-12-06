/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-10-07 17:37:55
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-09 00:36:29
 * @FilePath: \d28\expre-login\routes\getPubKey.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const express = require('express')
const createError = require('http-errors')
const router = express.Router()
const { getPublicKey } = require('../core/rsaControl')
const Key = require('../models/Key')

router.get('/', async (req, res, next) => {
  try {
    const key = await Key.findOne()
    if (!key) return next(createError(404, '数据库中还没有公钥'))

    return res.status(200).json({
      message: '获取公钥成功',
      data: { pubKey: key.content }
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/', async (req, res) => {
  const pubKey = await getPublicKey()
  return res.status(200).json({ message: '获取公钥成功', data: pubKey })
})

module.exports = router
