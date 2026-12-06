/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-20 17:30:35
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-12-02 20:10:33
 * @FilePath: \d32\expre-login\plugins\POPULATE_MAP.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */

//help to search for detailed content. e.g. comment when you ask for an article
module.exports = {
  Article: [
    { path: 'author', select: 'username nikname avatar' },
    { path: 'column', select: 'name' },
    {
      path: 'comments',
      select: 'content date uid',
      populate: { path: 'uid', select: 'nikname avatar' }
    }
  ],
  Comment: [{ path: 'uid', select: 'nikname avatar' }], //用户评论
  Column: [{
    path: 'aids',
    select: 'title cover date hit_num comment_num like_num author'
  }]
}
