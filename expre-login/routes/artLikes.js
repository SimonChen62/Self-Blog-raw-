const express = require('express')
const assert = require('http-assert')
const Article = require('../models/Article')
const router = express.Router()

router.post('/:id', async (req, res, next) => {
  try {
    const result = await Article.findByIdAndUpdate(
      req.params.id,
      { $inc: { like_num: 1 } },
      { new: true }
    )
    assert(result, 404, '文章不存在')
    return res.status(200).json({
      message: '点赞成功',
      data: { likes: result.like_num }
    })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
