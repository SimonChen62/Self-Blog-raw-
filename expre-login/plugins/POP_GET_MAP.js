/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-22 19:00:08
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-22 22:35:54
 * @FilePath: \d32\expre-login\plugins\POP_GET_MAP.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
// 查询资源详情后的联动操作, 查询article, 点击+1
module.exports = {
  Article: {
    queryAct: 'findByIdAndUpdate',
    options() {
      return {
        $inc: {
          hit_num: 1
        }
      }
    }
  }
}
