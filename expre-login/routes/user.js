/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-12-06 22:33:24
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-12-07 00:14:13
 * @FilePath: \d32\expre-login\routes\user.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const express = require('express')
const assert = require('http-assert')
const User = require('../models/User')
const Article = require('../models/Article')
const Column = require('../models/Column')

const router = express.Router()

//处理user信息
function publicUser(user) {
  const data = user.toObject()
  delete data.password
  delete data.pwd
  delete data.user_pwd
  return data
}

// 当前用户来自 access 中间件验证过的 JWT，不使用浏览器提交的用户 ID。
router.get('/', async (req, res, next) => {
  try {
    const userId = req.auth?._id
    assert(userId, 401, '请先登录')
    const [user, articleCount, columnCount] = await Promise.all([
      User.findById(userId),
      Article.countDocuments({ author: userId }),
      Column.countDocuments({ uid: userId })
    ])
    assert(user, 401, '用户不存在，请重新登录')
    return res.status(200).json({
      message: '查询成功',
      data: { ...publicUser(user), articleCount, columnCount }
    })
  } catch (error) {
    return next(error)
  }
})

router.put('/', async (req, res, next) => {
  try {
    const userId = req.auth?._id
    assert(userId, 401, '请先登录')
    // 此页面编辑头像、昵称、邮箱和签名；用户名、密码不通过这个接口修改。
    const changes = {}
    for (const field of ['nikname', 'email', 'signature', 'avatar']) {
      if (!Object.hasOwn(req.body, field)) continue
      assert(typeof req.body[field] === 'string', 400, `${field}必须是字符串`)
      changes[field] = req.body[field].trim()
    }
    assert(Object.keys(changes).length, 400, '没有可以修改的个人信息')
    if (Object.hasOwn(changes, 'avatar')) {
      assert(/^https?:\/\/[^\s]+$/i.test(changes.avatar), 400, '头像必须是有效的 HTTP 图片地址')
    }

    const update = { $set: changes }
    // 选填邮箱清空时移除字段，避免空字符串占用唯一邮箱索引。
    if (changes.email === '') {
      delete changes.email
      update.$unset = { email: 1 }
    }
    const user = await User.findByIdAndUpdate(userId, update, {
      runValidators: true,
      new: true
    })
    assert(user, 401, '用户不存在，请重新登录')
    return res.status(200).json({ message: '修改成功', data: publicUser(user) })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
