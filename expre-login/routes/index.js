const express = require('express')
const assert = require('http-assert')
const User = require('../models/User')

const router = express.Router()

router.post('/', async (req, res, next) => {
  try {
    const { username, _id } = req.auth
    const user = await User.findById(_id)

    assert(user && user.username === username, 401, 'Token 无效')

    return res.status(200).json({
      message: 'Token 验证成功',
      data: { _id: String(user._id), username: user.username }
    })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
