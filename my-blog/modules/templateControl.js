/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-10-23 20:35:04
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-01 17:16:35
 * @FilePath: \d32\my-blog\modules\templateControl.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
// 本身非法, 用webpack接管, 直接拿到handlebars.templates[], 给你完整字符串
import user from '../template/user.hbs'
import modelFrame from '../template/modelFrame.hbs'
import write from '../template/write.hbs'
import article from '../template/article.hbs'
import articles from '../template/articles.hbs'
import message from '../template/message.hbs'
import columns from '../template/columns.hbs'
import info from '../template/info.hbs'
import slide from '../template/slide.hbs'
import toolbar from '../template/toolbar.hbs'

const TEMPLATE_MAP = {
  user,
  modelFrame,
  write,
  article,
  articles,
  message,
  columns,
  info,
  slide,
  toolbar
}

export default class TemplateControl {
  constructor({
    wrap = 'body',
    name,
    data = {}
  }) {
    this.wrap = $(wrap)
    this.name = name
    this.data = data

    this.init()
  }

  init() {
    this.tempHandle = TEMPLATE_MAP[this.name]

    if (!this.tempHandle) {
      throw new Error(`找不到模板: ${this.name}`)
    }

    this.render()
  }

  render() {
    this.wrap.html(this.getHTML())
  }

  getHTML() {
    if (!this.tempHandle) {
      throw new Error(`找不到模板: ${this.name}`)
    }

    return this.tempHandle(this.data)
  }
  //返回一个静态dom节点, 方便选取添加, router渲染
  static render(name, data = {}) {
    const tempHandle = TEMPLATE_MAP[name]

    if (!tempHandle) {
      throw new Error(`找不到模板: ${name}`)
    }

    return tempHandle(data)
  }
}
