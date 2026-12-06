/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-10-13 23:03:54
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-10-30 18:37:04
 * @FilePath: \d32\my-blog\modules\main.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import { logoUrl } from './assets.js'
import 'bootstrap/dist/js/bootstrap.min.js'
import Action from './actionControl.js'
import './styles.js'

const assetMap = {
  logo: logoUrl
}

document.querySelectorAll('[data-asset]').forEach((image) => {
  image.src = assetMap[image.dataset.asset]
})

new Action()
