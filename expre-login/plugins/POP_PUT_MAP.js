/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-22 22:50:27
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-22 23:15:12
 * @FilePath: \d32\expre-login\plugins\POP_PUT_MAP.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
// revisable：允许修改的字段；authField：资源中记录所有者的字段 (可修改的人)
module.exports = {
  Article: {
    revisable: ['title', 'cover', 'body'],
    authField: 'author'
  },
  User: {
    revisable: ['password', 'email', 'nikname'],
    authField: '_id'
  },
  Comment: {
    revisable: ['content'],
    authField: 'uid'
  },
  Column: {
    revisable: ['name'],
    authField: 'uid'
  }
}
