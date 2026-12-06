/*
* @Author: SimonChen62 430395359@qq.com
* @Date: 2026-10-14 15:52:50
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-10-30 17:34:48
* @FilePath: \d32\my-blog\public\js\modelControl.js
* @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
*/
import modalMap from './modelMap.js'
import RegExpVerify from '../../modules/validate.js'


export default class ModelPop {

  constructor({ hbsTempl, wrap = $('.blog-modal'),
    successCallback = (data) => {
      console.log('提交成功', data)
    }, closeCallback = (data) => {
      console.log('关闭页面', data)
    } }) {
    this.hbsTemp = hbsTempl
    this.data = {}
    this.wrap = wrap
    this.html = ''
    this.successCallback = successCallback
    this.closeCallback = closeCallback
    this.wrap.hide()
  }

  render(modalType) {
    this.modalType = modalType
    let data = modalMap[modalType]
    this.html = this.hbsTemp(data)
    this.draw()
  }

  draw() {
    this.wrap.html(this.html).show()
  }

  close() {
    this.closeCallback()
    this.wrap.hide()
  }
  confirm() {
    // 拿到原生[0]
    const form = this.wrap.find('form')[0]
    const result = new RegExpVerify(form).verify()

    this.wrap.find('[data-error-for]').text('')

    if (!result.valid) {
      for (let [field, message] of Object.entries(result.errors)) {
        this.wrap.find(`[data-error-for="${field}"]`).text(message)
      }

      //聚焦第一个
      const firstField = Object.keys(result.errors)[0]
      const input = this.wrap.find(`input[name=${firstField}]`)
      input.trigger('focus')

      return
    }

    this.successCallback({
      type: this.modalType,
      values: result.values
    })
  }
}
