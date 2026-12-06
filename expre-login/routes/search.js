/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-22 22:50:27
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-12-06 16:19:32
 * @FilePath: \d32\expre-login\routes\search.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const express = require('express')
const assert = require('http-assert')
const Article = require('../models/Article')
const { pagination } = require('../core/util/util')
const router = express.Router()

router.get('/', async (req, res, next) => {
  try {
    assert(typeof req.query.q === 'string' && req.query.q.trim(), 400, '请输入搜索关键词')
    // 把用户输入按普通文字匹配,不作为正则操作符。
    const keyword = req.query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const regExp = new RegExp(keyword, 'i')
    const result = await pagination({
      model: Article,
      query: {
        $or: [
          { title: { $regex: regExp } },
          { body: { $regex: regExp } }
        ]
      },
      options: 'title',
      page: 1,
      size: 100,
      dis: 8
    })
    return res.status(200).json({ message: '查询成功', data: result })
  } catch (error) {
    return next(error)
  }
})

module.exports = router
