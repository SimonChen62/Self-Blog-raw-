/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-10-18 00:56:29
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-10-30 17:41:58
 * @FilePath: \d32\my-blog\modules\validate.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import Validator from 'validator.tool'
const rules = {
  nikname: {
    validate(value) {
      return /^[0-9a-zA-Z\u0391-\uFFE5]{1,8}$/.test(String(value ?? '').trim())
        ? '' : '昵称可包含数字、英文或汉字，1-8位'
    }
  },
  signature: {
    validate(value) {
      return String(value ?? '').trim().length <= 200 ? '' : '签名最多200个字符'
    }
  },
  username: {
    validate(value) {
      const username = String(value ?? '')
      if (!username.trim()) {
        // console.log("前端错误")
        return '账号必填'
      }
      if (!/^(?!\d+$)(?![a-zA-Z]+$)[a-zA-Z0-9]{6,8}$/.test(username)) {
        // console.log("前端错误")
        return '账号应为 6-8 位，并同时包含字母和数字'
      }
      // console.log("前端通过")
      return ''
    }
  },

  email: {
    validate(value) {
      const email = String(value ?? '').trim()
      if (!email) return ''
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : '请输入合法邮箱地址'
    }
  },

  password: {
    validate(value) {
      const password = String(value ?? '')

      if (!password.trim()) {
        // console.log("前端错误")
        return '密码必填'
      }
      if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,12}$/.test(password)) {
        // console.log("前端错误")
        return '密码应为 8-12 位，并包含大写字母、小写字母和数字'
      }
      // console.log("前端通过")
      return ''
    }
  }
}

export default class RegExpVerify {
  constructor(form) {
    this.validator = new Validator({
      form,
      rules
    })
  }

  verify() {
    // 按照给的规则和表单进行校验, 有错就会存在errorMessages
    // errorMessages: {
    //   username: '账号格式应为 6-8 位字母或数字',
    //     password: '密码必填'
    // }

    const valid = this.validator.allValid()

    const values = this.validator.getValues()
    // 选填邮箱留空时不发送字段，保持后端 optional + sparse 的约定。
    if ('email' in values) {
      values.email = values.email.trim()
      if (!values.email) delete values.email
    }

    return {
      valid,
      values,
      errors: { ...this.validator.errorMessages }
    }
  }
}
