/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-29 00:27:18
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-30 23:29:01
 * @FilePath: \d32\my-blog\modules\editor.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import wangEditor from 'wangeditor'
import store from 'store'
import Message from './message.js'

// Keep the editor's upload protocol aligned with the backend's 100 KiB limit.
const IMAGE_MAX_SIZE = 100 * 1024

export default class EditorControl {
  constructor() {
    this.editor = null
    this.destroyPromise = null
  }

  async init({ selector = '.blog-write--wrap', initialHTML = '' } = {}) {
    await this.destroy()

    this.editor = new wangEditor(selector)
    this.editor.config.focus = false //不自动聚焦
    this.editor.config.uploadImgServer = 'http://127.0.0.1:3000/upload/article' //和文章是独立的, 不会被拦截器获取
    this.editor.config.uploadImgMaxSize = IMAGE_MAX_SIZE
    this.editor.config.uploadImgAccept = ['jpg', 'jpeg', 'png', 'gif', 'bmp']
    this.editor.config.uploadImgMaxLength = 5
    this.editor.config.uploadFileName = 'file'
    this.editor.config.uploadImgHeaders = {
      Authorization: `Bearer ${store.get('blog-stamp') || ''}`
    }
    this.editor.config.uploadImgHooks = {
      //注册回调hook
      customInsert: (insertImage, result) => { //编辑器给的插入图片函数
        //拿到多个地址
        const imageURLS = result?.data?.fileURLS
        if (!Array.isArray(imageURLS) || imageURLS.length === 0) {
          new Message('图片上传响应缺少图片地址').danger()
          return
        }
        imageURLS.forEach(imageURL => insertImage(imageURL))
      },
      fail: (xhr, editor, result) => {
        new Message(result?.message || '图片上传失败').danger()
      },
      error: (xhr) => {
        console.error('[正文图片上传失败]:', xhr.status, xhr.responseText)
        new Message('图片上传失败，请检查登录状态和图片大小').danger()
      }
    }

    this.editor.create() //真正创建所有
    //给默认内容, 可能是继承的啥的
    if (initialHTML) this.editor.txt.html(initialHTML)
    return this.editor
  }

  destroy() {
    if (this.destroyPromise) return this.destroyPromise

    const editor = this.editor
    if (!editor) return Promise.resolve()

    // wangEditor v4 schedules menu-state checks for 100ms later. Keep its DOM
    // alive until those callbacks finish, then let the router replace the view.
    this.editor = null
    this.destroyPromise = new Promise((resolve) => {
      setTimeout(() => {
        editor.destroy()
        this.destroyPromise = null
        resolve()
      }, 120)
    })
    return this.destroyPromise
  }
}
