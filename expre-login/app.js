/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-10-07 16:14:42
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-27 18:13:33
 * @FilePath: \d28\expre-login\app.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const createError = require('http-errors');
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const logger = require('morgan');
const cors = require('cors')
const indexRouter = require('./routes/index');
const { adminRouter } = require('./routes/admin')
const userRouter = require('./routes/user')
const getPublicKey = require('./routes/getPubKey')
const uploadRouter = require('./routes/upload')
const artLikesRouter = require('./routes/artLikes')
const access = require('./middleware/access')

const { busRouter } = require('./routes/bus')
const { mongoose } = require('./plugins/db')
const resourceMiddleware = require('./middleware/resource')
const errorHandler = require('./middleware/error')

const app = express();
app.use(cors({
  "origin": true, //true 设置为 req.origin.url
  "methods": "GET,HEAD,PUT,PATCH,POST,DELETE", //容许跨域的请求方式
  "allowedHeaders": "x-requested-with,Authorization,token, content-type", //跨域请求头
  "preflightContinue": false, // 是否通过next() 传递options请求 给后续中间件 
  "maxAge": 1728000, //options预验结果缓存时间 20天
  "credentials": true, //携带cookie跨域
  "optionsSuccessStatus": 200 //options 请求返回状态码
}))
// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'hbs');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'uploads')));

// 静态文件公开；下面的业务接口默认检查 JWT，由 access 配置例外。
app.use(access)

app.use('/', indexRouter);
app.use('/admin', adminRouter)
app.use('/user', userRouter)
app.use('/getpublickey', getPublicKey)
app.use('/keys', getPublicKey)
app.use('/upload', uploadRouter)
// 和老师今天一致：搜索并入 GET /api/rest/articles?q=关键词。
app.use(['/articles/likes', '/likes'], artLikesRouter)

//资源路由
app.use('/api/rest/:resource', resourceMiddleware(), busRouter)

// catch 404 and forward to error handler
app.use(function (req, res, next) {
  next(createError(404));
});

// error handler
app.use(errorHandler);

module.exports = app;
