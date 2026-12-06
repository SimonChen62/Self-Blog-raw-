/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-09 00:33:49
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-12-07 00:03:37
 * @FilePath: \d32\expre-login\models\User.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const mongoose = require('mongoose')
const { encrypt } = require('../core/util/util')

const schema = new mongoose.Schema({
  username: {
    required: [true, '用户名必填'],
    type: String,
    validate: {
      validator(val) {
        return /^(?!\d+$)(?![a-zA-Z]+$)[a-zA-Z0-9]{6,8}$/.test(val)
      },
      message: "用户名必须为 数字+字母 6-8位"
    },
    //唯一
    unique: true
  },
  password: {
    type: String,
    select: false,
    required: [true, '密码必填'],
    set(val) {
      return encrypt(val)
    }
  },
  email: {
    type: String,
    validate: {
      validator: function (val) {
        return /^[a-z0-9]+([._\\-]*[a-z0-9])*@([a-z0-9]+[-a-z0-9]*[a-z0-9]+.){1,63}[a-z0-9]+$/.test(val)
      },
      message: "请输入合法邮箱地址"
    },
    unique: true,
    sparse: true
  },
  avatar: {
    type: String, //URL,
    default: "http://127.0.0.1:3000/images/logo.jpg"
  },

  nikname: {
    type: String,
    validate: {
      validator: function (val) {
        return /^[0-9a-zA-Z\u0391-\uFFE5]{1,8}$/.test(val)
      },
      message: "昵称可包含 数字/英文/汉字 1-8位"
    }
  },

  signature: {
    type: String,
    maxlength: [200, '签名最多200个字符'],
    default: '这个人很懒, 什么都没有写~'
  }
})

module.exports = mongoose.model("User", schema) 
