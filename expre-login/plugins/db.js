/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-09 00:45:09
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-16 11:21:29
 * @FilePath: \d32\expre-login\plugins\db.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const mongoose = require("mongoose")

mongoose.connect("mongodb://localhost:27017/db_blog")
  .catch(err => console.error("数据库连接失败", err))

let db = mongoose.connection

db.on("error", (err) => {
  console.error("数据库连接失败", err)
})

db.once("open", () => {
  console.log("数据库连接成功")
})


module.exports = {
  mongoose
}
