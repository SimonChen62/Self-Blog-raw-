const express = require('express')
const assert = require('http-assert')
const User = require('../models/User')
const { decrypt } = require('../core/util/util')
const { sendToken } = require('../core/sendToken')

const router = express.Router()

// 登录、注册共用参数校验、token 签发和响应，保留各自的数据库操作。
async function handleAdmin(classify, req, res, next) {
  try {
    assert(['login', 'register'].includes(classify), 400, '无效的请求')
    const { username, email, avatar, nikname } = req.body
    const { password } = req.body
    assert(typeof username === 'string' && username.trim(), 422, '用户名必填')
    assert(typeof password === 'string' && password.trim(), 422, '密码必填')

    let user
    if (classify === 'login') {
      user = await User.findOne({ username: username.trim() }).select('+password')
      assert(user, 422, '用户不存在')
      // 前端传来一次 RSA 密文；数据库保存的是 setter 再加密后的密文。
      // 两边都解密到明文后比较，避免 RSA 每次加密产生不同密文。
      let requestPassword
      let savedPassword
      try {
        requestPassword = decrypt(password)
        savedPassword = decrypt(decrypt(user.password))
      } catch (error) {
        assert(false, 422, '账号或密码错误')
      }
      assert.equal(requestPassword, savedPassword, 422, '账号或密码错误')
    } else {
      //是数据库不接受就直接抛出错误走catch
      user = await User.create({
        username: username.trim(), password, email, avatar, nikname
      })
    }

    const token = await sendToken(user) //拿到签名实例化对象 token
    return res.status(classify === 'register' ? 201 : 200).json({
      message: classify === 'register' ? '注册成功' : '登录成功',
      data: { userId: user._id, token }
    })
  } catch (error) {
    return next(error)
  }
}

router.post('/:classify', (req, res, next) => {
  return handleAdmin(req.params.classify, req, res, next)
})

module.exports = { adminRouter: router, handleAdmin }
