# Self Blog · 个人博客学习项目

基于 Node.js、Express、MongoDB 和原生 JavaScript 的个人博客练习项目。在课程模板基础上逐步完成前后端接口对接、文章编辑、图片上传、评论、分类和个人资料管理。

前端使用 Webpack 构建，后端提供 REST 风格接口。仓库保留课程学习过程中的模块命名和部分早期练习文件，适合结合源码学习完整业务流程。

## 功能

- **注册与登录**：前端获取 RSA 公钥并加密密码，后端验证后签发 JWT；请求拦截器为需要登录的接口携带凭证。
- **文章**：列表、详情、标题或正文关键词查询、分类筛选、发布，以及编辑自己的文章。
- **富文本编辑**：wangEditor 4 编辑器、正文多图上传、独立封面上传；新文章未单独选择封面时可使用正文首图。
- **分类**：登录后创建分类，分类页列出当前用户的分类；Packery 负责卡片布局。
- **评论**：查看文章评论，登录后发表评论，评论者身份由后端从 JWT 获取。
- **个人信息**：读取昵称、邮箱、签名和个人文章/分类数量；修改资料；头像选择、预览、上传和保存。
- **页面反馈**：表单校验、请求错误提示、保存期间阻止重复提交、失败后允许重试。

文章列表展示公开文章；“我的分类”和侧栏数量按当前用户统计。项目目前没有管理员角色体系，登录用户可以创建分类。详情中的点赞图标用于显示数量，尚未接入前端点击点赞。

## 技术栈

| 部分 | 技术 |
| --- | --- |
| 前端 | JavaScript ES Modules、jQuery、Handlebars、Stylus、Bootstrap 3 / Bootstrap Icons |
| 前端构建与路由 | Webpack 5、sme-router（Hash 模式） |
| 请求与编辑器 | Axios、wangEditor 4、JSEncrypt、Packery |
| 后端 | Node.js、Express 4、Mongoose、Multer |
| 数据库与登录 | MongoDB、jsonwebtoken、express-jwt、node-rsa |
| 后端测试 | Node.js 内置 test runner |

## 目录

```text
Self-Blog-raw-/
├── my-blog/                   # 前端
│   ├── modules/               # Http、路由、事件、编辑器、校验等
│   ├── template/              # Handlebars 页面模板
│   ├── styl/                  # Stylus 样式
│   ├── views/index.html       # Webpack 的 HTML 模板
│   ├── public/                # 前端本地图片与辅助模块
│   ├── tests/                 # Playwright 浏览器回归测试（模拟接口）
│   └── config/                # Webpack 配置
└── expre-login/               # 后端
    ├── routes/                # 登录注册、资源、上传、个人信息接口
    ├── middleware/            # JWT、资源选择、错误处理中间件
    ├── models/                # User、Article、Column、Comment 等模型
    ├── plugins/               # 关联更新、populate、允许修改字段配置
    ├── core/                  # RSA、JWT 和分页等辅助逻辑
    ├── scripts/init-keys.js   # 首次运行时生成本地密钥
    ├── test/                  # 后端回归测试
    ├── auth/                  # 本地密钥，不上传 GitHub
    └── uploads/               # 运行时上传文件，不上传 GitHub
```

## 本地运行

### 1. 环境

- 建议使用 **Node.js 24 LTS** 和 npm。当前 webpack-dev-server 需要 Node.js 22.15 或更新版本。
- 安装并启动 **MongoDB**。
- 后端默认使用 `http://127.0.0.1:3000`；前端现有开发脚本使用 `http://localhost:8080`。

克隆仓库：

```bash
git clone https://github.com/SimonChen62/Self-Blog-raw-.git
cd Self-Blog-raw-
```

### 2. 启动后端

在第一个终端执行：

```bash
cd expre-login
npm ci
npm run init:keys
npm start
```

默认数据库连接写在 `expre-login/plugins/db.js`：

```text
mongodb://localhost:27017/db_blog
```

首次写入时 MongoDB 会建立相应数据和集合，不需要导入作者的数据库。若使用其他数据库地址，请修改该配置。

`init:keys` 会在 `auth/` 中生成 `private.cer` 和 `public.cer`。已有完整密钥时不会覆盖；后端启动前需要这些文件。

**保留好已有密钥。** 当前课程代码使用 RSA 处理密码，替换密钥会影响旧密码的解密和旧 JWT 的验证。仓库不附带作者的密钥、账号或数据库。

### 3. 启动前端

在第二个终端，从仓库根目录执行：

```bash
cd my-blog
npm ci
npm start
```

浏览器打开 `http://localhost:8080`。这里使用的是项目已有的 Webpack 开发脚本，没有额外搭建另一套服务。

也可以构建后查看：

```bash
cd my-blog
npm run build
```

随后用 VS Code Live Server 打开 **`my-blog/dist/index.html`**。`dist` 是每次构建生成的目录，因此没有提交到仓库。请通过 HTTP 服务访问，不要双击 HTML 使用 `file://`。

`views/index.html` 是构建模板，不是浏览器直接运行的成品页面。

### 4. 第一次使用

1. 注册账号。用户名要求 **6–8 位字母和数字组合**；密码要求 **8–12 位，包含大写字母、小写字母和数字**。注册邮箱选填。
2. 进入“分类”，创建一个自己的分类。
3. 回到首页，从工具栏点击“写文章”，填写标题、分类和正文后提交。
4. 打开详情，可以查看内容、编辑自己的文章或发表评论。
5. 点击右上角头像进入个人信息页，修改昵称、邮箱、签名或更换头像。

## 图片和个人信息

- 单张图片上限目前为 **100 KiB（102400 字节）**，配置位于 `expre-login/config.js`；前端编辑器与头像校验也使用相同限制。
- 编辑器正文一次最多上传 5 张图片。独立封面一次选择一张。
- 头像支持 JPG、PNG、GIF、WebP，一次一张；选图时只预览，点击“保存修改”才上传并保存头像地址。
- 文件保存到后端 `uploads/article/` 或 `uploads/user/`；MongoDB 保存图片 URL。仅上传图片成功还不等于文章或个人资料已经保存。
- 个人信息页用户名只读；`PUT /user` 根据 JWT 确定当前用户，只接收头像、昵称、邮箱和签名等资料字段。

后端的文件 URL 配置在 `expre-login/config.js`；前端 API 地址在 `my-blog/modules/Http.js`，编辑器上传地址在 `my-blog/modules/editor.js`。如果修改端口或部署地址，需要同步调整这些位置。

## 验证

后端测试：

```bash
cd expre-login
npm ci
npm test
```

测试覆盖查询条件、分页排序、日期转换、评论身份、个人资料和头像上传等行为。上传测试使用临时目录，不操作本地业务数据库。

前端构建检查：

```bash
cd my-blog
npm ci
npm run build
```

目前前端 `npm test` 还是脚手架占位命令，不是已配置的测试入口。构建可能提示第三方依赖体积较大，这与构建失败不同。

浏览器回归测试另用 Python 运行（先构建前端，需要 Python 3 和 Playwright）：

```bash
python -m pip install playwright
python -m playwright install chromium
cd my-blog
python tests/editor-actions.test.py
```

它使用实际前端构建和模拟 API 响应，检查文章保存重试、多图插入、评论、分类和搜索流程，不向业务数据库写数据。

## 常见问题

**启动报 `auth/public.cer` 不存在**

先在后端运行 `npm run init:keys`。不要把自己的私钥提交到 Git。

**后端提示数据库连接失败**

确认 MongoDB 已运行，检查 `plugins/db.js` 中的连接地址；必要时把 `localhost` 改为 `127.0.0.1`。

**首页有文章，但“我的分类”显示为空**

首页文章公开展示；分类页按当前账号的 `uid` 查询。分类依据 `_id` 关联，创建一个同名分类不会自动关联旧文章。

**提交文章时提示 `author已存在` 或 `title已存在`**

如果使用的是早期练习数据库，检查 `articles` 集合是否还残留 `author_1`、`title_1` 唯一索引。当前 Article 模型未要求作者或标题唯一；旧索引不会因删除模型里的 `unique` 而自动消失。确认索引用途后处理相应旧索引，不要删除文章数据。

**登录失败或显示旧资料**

检查后端是否运行、token 是否失效，以及是否更换过 RSA 密钥。换用新的后端密钥时，浏览器还可能缓存旧公钥，需要清理本站 Local Storage 中的 `blog-publicKey` 后重试。

## 项目说明

这是课程学习与个人练习源码，保留了部分历史代码，不是生产部署模板。例如 RSA 密码存储是课程实现；面向真实用户时仍需完善密码哈希、富文本清理、接口权限与部署配置等。

`.gitignore` 已排除依赖、构建产物、旧压缩包、密钥和个人上传文件。它们仍保留在作者本地，不会随此仓库发布。

第三方库的使用许可请参阅各自项目；本仓库没有额外添加新的开源许可证。
