/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-27 13:24:47
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-27 19:15:34
 * @FilePath: \d32\my-blog\modules\message.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import Template from './templateControl.js'

// 和老师一样：负责显示提示，不负责改变 Promise 的成功/失败状态。
export default class Message {
  constructor(msg = '未知错误') {
    this.msg = msg
    this.wrap = $('.blog-message')
  }

  success() { this.html('success') }
  info() { this.html('info') }
  warning() { this.html('warning') }
  danger() { this.html('danger') }

  html(type) {
    const element = $(Template.render('message', { type, msg: this.msg }))
    this.wrap.append(element)
    element.addClass('show move')
    //定时消除
    window.setTimeout(() => element.remove(), 3300)
  }
}
