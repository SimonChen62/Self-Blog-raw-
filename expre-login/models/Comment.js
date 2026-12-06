/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-13 16:33:52
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-13 16:33:56
 * @FilePath: \d32\expre-login\models\Comment.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const mongoose = require('mongoose')
const { formatDate } = require('../core/util/util')
const schema = new mongoose.Schema({
  content: {
    type: String,
    required: true,
  },
  //更新日期
  date: {
    type: mongoose.SchemaTypes.Date,
    default: Date.now,
    get: value => formatDate(value, 'yyyy年MM月dd日 hh:mm:ss')
  },
  //评论者 id
  uid: {
    type: mongoose.SchemaTypes.ObjectId,
    ref: "User",
    required: true
  },
  //文章 id
  aid: {
    type: mongoose.SchemaTypes.ObjectId,
    ref: "Article",
    required: true
  }
})

schema.set('toJSON', { getters: true })
schema.set('toObject', { getters: true })
module.exports = mongoose.model('Comment', schema)
