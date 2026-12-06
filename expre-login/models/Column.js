/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-13 16:34:44
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-13 16:34:48
 * @FilePath: \d32\expre-login\models\Columns
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const mongoose = require('mongoose')
const { formatDate } = require('../core/util/util')
const schema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  //更新日期
  date: {
    type: mongoose.SchemaTypes.Date,
    default: Date.now,
    get: value => formatDate(value, 'yyyy年MM月dd日 hh:mm:ss')
  },
  //文章 ids
  aids: [{
    type: mongoose.SchemaTypes.ObjectId,
    ref: "Article"
  }],
  // 分类创建者，用于修改权限校验。
  uid: {
    type: mongoose.SchemaTypes.ObjectId,
    ref: 'User',
    required: true
  }
})

schema.set('toJSON', { getters: true })
schema.set('toObject', { getters: true })
module.exports = mongoose.model('Column', schema)
