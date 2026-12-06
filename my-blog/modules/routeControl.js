import Template from './templateControl.js'
import Http from './Http.js'
import RouterModule from 'sme-router'
import store from 'store'
import Message from './message.js'
import Packery from 'packery'
import { formatArticle, formatDate } from './util.js'
import { logoUrl } from './assets.js'
import EditorControl from './editor.js'
import modalMap from '../public/js/modelMap.js'

// routeName 决定渲染容器；tempName 决定用哪一个模板。
const ROUTE_MAP = {
  index: { wrap: '.blog-container', tempName: 'articles' },
  user: { wrap: '.blog-head--login' },
  slide: { wrap: '.blog-slide-wrap' },
  toolbar: { wrap: '.blog-toolbar' },
  info: { wrap: '.blog-container' },
  articles: { wrap: '.blog-container' },
  columns: { wrap: '.blog-container' },
  columnArticles: { wrap: '.blog-container', tempName: 'articles' },
  article: { wrap: '.blog-container' },
  write: { wrap: '.blog-container' },
  editArticle: { wrap: '.blog-container', tempName: 'write' }
}

const Router = RouterModule.default
const pageRouter = new Router('page')
const editorControl = new EditorControl()
const userIdKey = 'blog-userId'
const userInfoKey = 'blog-userInfo'
let columnLayout = null
let columnLayoutResizeHandler = null
let submittingArticle = false
let submittingComment = false
let submittingColumn = false
let editingArticleId = null

// 必须在真正渲染时选择容器，避免 await 期间其他路由切换了 _mount(dom节点)
function renderHandle(routeName, data = {}) {
  const config = ROUTE_MAP[routeName]
  if (config.wrap === '.blog-container') destroyColumnLayout()
  const mount = document.querySelector(config.wrap)
  pageRouter._mount = mount
  pageRouter.render(Template.render(config.tempName || routeName, data))
  if (config.wrap === '.blog-container') mount.scrollTop = 0

  if (routeName === 'columns') initColumnLayout()
}

async function destroyEditor() {
  await editorControl.destroy()
}

function destroyColumnLayout() {
  if (columnLayoutResizeHandler) {
    window.removeEventListener('resize', columnLayoutResizeHandler)
    columnLayoutResizeHandler = null
  }
  if (columnLayout) {
    columnLayout.destroy()
    columnLayout = null
  }
}

function initColumnLayout() {
  const grid = document.querySelector('.blog-column--grid')
  if (!grid?.querySelector('.blog-column--item')) return

  columnLayout = new Packery(grid, {
    itemSelector: '.blog-column--item',
    gutter: 12,
    percentPosition: true
  })
  columnLayoutResizeHandler = () => columnLayout?.layout()
  window.addEventListener('resize', columnLayoutResizeHandler)
}

async function loadColumns() {
  const currentUser = await renderUser()
  const userId = currentUser?._id
  if (!userId) {
    renderHandle('columns', { list: [], isLoggedIn: false })
    return
  }

  const result = await Http({
    type: 'columns',
    data: { page: 1, size: 100, uid: userId }
  })
  const cardSizes = ['', 'is-wide', 'is-tall', 'is-large']
  const list = result.list.map(column => ({
    ...column,
    layoutClass: cardSizes[Math.min(column.aids?.length || 0, 3)]
  }))
  renderHandle('columns', { list, isLoggedIn: Boolean(currentUser) })
}

async function loadArticles({ column, q = '' } = {}) {
  const currentPath = window.location.hash
  const data = { page: 1, size: 100 }
  if (column) data.column = column
  if (q) data.q = q
  const [columnInfo, result] = await Promise.all([
    column ? Http({ type: 'column', data: { id: column } }) : null,
    Http({ type: 'articles', data })
  ])
  // 等待请求时若已进入其他页面，不再用旧结果覆盖页面。
  if (currentPath !== window.location.hash) return
  renderHandle('articles', {
    ...result,
    columnId: data.column,
    columnName: columnInfo?.name,
    keyword: q,
    list: result.list.map(formatArticle)
  })
  console.log('[文章查询] 条件:', data, '本页条数:', result.count)
}

async function showArticleList(query = {}) {
  const currentPath = window.location.hash
  await destroyEditor()
  await renderUser()
  if (currentPath !== window.location.hash) return
  renderHandle('toolbar', {
    list: [{ route: 'write', content: '写文章', icon: 'edit' }]
  })
  try {
    await loadArticles(query)
  } catch (error) {
    console.error('[文章列表失败]:', error.response?.data || error)
    document.querySelector('.blog-container').textContent = '文章加载失败，请稍后重新搜索或返回首页。'
  }
}

// 跳转不同的搜索地址；相同地址则直接重新查询，不依赖 hashchange。
export function handleArticleSearch(value) {
  const q = String(value || '').trim()
  const [routePath, queryString = ''] = window.location.hash.slice(1).split('?')
  const column = routePath.startsWith('/column/')
    ? decodeURIComponent(routePath.slice('/column/'.length))
    : routePath === '/articles' ? new URLSearchParams(queryString).get('column') : null
  const params = []
  if (q) params.push(`q=${encodeURIComponent(q)}`)
  if (column) params.push(`column=${encodeURIComponent(column)}`)
  const path = '/articles' + (params.length ? '?' + params.join('&') : '')
  if (window.location.hash.slice(1) === path) return showArticleList({ column, q })
  pageRouter.go(path, { routeName: 'articles' })
}

async function loadArticleDetail(id) {
  const currentPath = window.location.hash
  const currentUser = await renderUser()
  const result = await Http({ type: 'article', data: { id } })
  if (currentPath !== window.location.hash) return
  const articleView = formatArticle(result)
  const comments = (result.comments || []).map(comment => ({
    ...comment,
    date: formatDate(comment.date),
    displayName: comment.uid?.nikname || comment.uid?.username || '用户',
    avatarUrl: comment.uid?.avatar || logoUrl
  }))
  renderHandle('article', {
    ...articleView,
    comments,
    avatarFallback: logoUrl,
    isLoggedIn: Boolean(currentUser),
    canEdit: currentUser?.username === articleView.author?.username
  })
  //循环渲染
  renderHandle('toolbar', {
    list: [
      { icon: 'heart-empty', label: '点赞', content: result.like_num },
      { icon: 'eye-open', label: '浏览', content: result.hit_num },
      { icon: 'edit', label: '评论', content: result.comment_num }
    ]
  })
  console.log('[详情] 已从数据库读取文章:', result._id)
}


//评论处理提交
export async function handleCommentSubmit({ aid, content }) {
  const trimmedContent = String(content || '').trim()
  if (!trimmedContent) return new Message('评论内容不能为空').warning()
  if (!store.get('blog-stamp')) return new Message('请先登录再发表评论').warning()
  if (submittingComment) return

  submittingComment = true
  try {
    await Http({ type: 'postComment', data: { aid, content: trimmedContent } })
    new Message('评论发表成功').success()
    await loadArticleDetail(aid)
  } catch (error) {
    console.error('[评论提交失败]:', error.response?.data || error)
  } finally {
    submittingComment = false
  }
}

export async function handleCreateColumn(name) {
  const trimmedName = String(name || '').trim()
  if (!trimmedName) return new Message('分类名称不能为空').warning()
  if (!store.get('blog-stamp')) return new Message('请先登录再创建分类').warning()
  if (submittingColumn) return

  submittingColumn = true
  try {
    await Http({ type: 'postColumn', data: { name: trimmedName } })
    new Message('分类创建成功').success()
    await loadColumns()
  } catch (error) {
    console.error('[分类创建失败]:', error.response?.data || error)
  } finally {
    submittingColumn = false
  }
}

// 新文章没有单独选择封面时，使用正文中的第一张图片作为封面
function getFirstImageURL(html) {
  const container = document.createElement('div')
  container.innerHTML = html
  return container.querySelector('img')?.getAttribute('src') || ''
}

// 有 token 也要到后端验证，不能只凭本地存储就显示已登录。
function renderGuest() {
  store.remove(userInfoKey)
  store.remove(userIdKey)
  renderHandle('user', { isLogin: false })
  renderHandle('slide', {
    isLogin: false,
    displayName: '访客',
    avatarUrl: logoUrl,
    avatarFallback: logoUrl,
    signature: '登录后查看和修改个人信息'
  })
}

async function renderUser() {
  if (!store.get('blog-stamp')) {
    renderGuest()
    return
  }
  try {
    await Http({ type: 'user', silent: true })
    const user = await Http({ type: 'getUserInfo', silent: true })
    store.set(userIdKey, user._id)
    store.set(userInfoKey, user)
    const view = {
      ...user,
      isLogin: true,
      displayName: user.nikname || user.username,
      avatarUrl: user.avatar || logoUrl,
      avatarFallback: logoUrl,
      signature: user.signature || ''
    }
    //右上角头像
    renderHandle('user', view)
    //左侧信息
    renderHandle('slide', view)
    console.log('[登录状态] 后端验证成功:', user.username)
    return user
  } catch (error) {
    renderGuest()
    console.warn('[登录状态] 验证失败:', error.message)
    return null
  }
}

pageRouter.use((req) => {
  req.routeName = req.body?.routeName
  if (req.url !== '/user') renderHandle('toolbar', { list: [] })
})

//个人信息页面
pageRouter.route('/info', async () => {
  const currentPath = window.location.hash
  await destroyEditor()
  const user = await renderUser()
  if (currentPath !== window.location.hash) return
  if (!user) {
    new Message('请先登录再查看个人信息').warning()
    return pageRouter.go('/index', { routeName: 'index' })
  }
  const config = modalMap.info
  const formData = config.formData.map(field => {
    const item = { ...field }
    if (field.query === 'nikname') {
      item.value = user.nikname || user.username
    } else {
      item.value = user[field.query] || ''
    }
    return item
  })
  renderHandle('info', {
    ...config,
    formData,
    avatarUrl: user.avatar || logoUrl,
    avatarFallback: logoUrl
  })
})

export async function handleProfileSubmit(data) {
  try {
    await Http({ type: 'putUserInfo', data })
    // 不只改本地文字，重新查询后端，让侧栏和缓存保持一致。
    await renderUser()
    new Message('个人信息修改成功').success()
    pageRouter.go('/index', { routeName: 'index' })
  } catch (error) {
    console.error('[个人信息修改失败]:', error.response?.data || error)
  }
}

pageRouter.route('/index', () => {
  pageRouter.go('/articles', { routeName: 'articles' })
})

pageRouter.route('/articles', req => showArticleList(req.query || {}))

pageRouter.route('/user', async () => {
  // 登录区域变化不销毁正文区，首页列表仍然保留。
  await renderUser()
})

pageRouter.route('/columns', async () => {
  await destroyEditor()
  try {
    await loadColumns()
  } catch (error) {
    console.error('[分类加载失败]:', error.response?.data || error)
    document.querySelector('.blog-container').textContent = '分类加载失败，请稍后重试。'
  }
})

pageRouter.route('/column/:id', async (req) => {
  await showArticleList({ column: req.params.id })
})

pageRouter.route('/write', async (req) => {
  if (!store.get('blog-stamp')) {
    new Message('请先登录再写文章').warning()
    return pageRouter.go('/index', { routeName: 'index' })
  }
  await destroyEditor()
  editingArticleId = null
  try {
    const user = await renderUser()
    if (!user) {
      new Message('登录已失效，请重新登录').warning()
      return pageRouter.go('/index', { routeName: 'index' })
    }
    const result = await Http({ type: 'columns', data: { page: 1, size: 100, uid: user._id } })
    const columnId = req.query?.column
    const columns = result.list.map(column => ({ ...column, selected: column._id === columnId }))
    renderHandle('write', { columns })
    await editorControl.init()
    if (!result.list.length) {
      new Message('还没有分类，请先到分类页面创建一个分类').warning()
    }
  } catch (error) {
    console.error('[编辑页] 分类加载失败:', error.response?.data || error)
  }
})

// Edit uses its own prefix so it cannot also match the non-terminal /article/:id route.
pageRouter.route('/edit-article/:id', async (req) => {
  if (!store.get('blog-stamp')) {
    new Message('请先登录再编辑文章').warning()
    return pageRouter.go('/index', { routeName: 'index' })
  }

  await destroyEditor()
  editingArticleId = null
  try {
    const article = await Http({
      type: 'article',
      data: { id: req.params.id }
    })
    const currentUser = await renderUser()

    if (currentUser?.username !== article.author?.username) {
      new Message('只能编辑自己发布的文章').danger()
      return pageRouter.go('/article/' + encodeURIComponent(req.params.id), {
        routeName: 'article', id: req.params.id
      })
    }

    editingArticleId = String(article._id)
    renderHandle('editArticle', { article, isEditing: true })
    await editorControl.init({ initialHTML: article.body })
    console.log('[文章编辑] 已载入文章:', article._id)
  } catch (error) {
    editingArticleId = null
    console.error('[文章编辑读取失败]:', error.response?.data || error)
  }
})

// 拿到id, 刷新详情页时仍能重新请求同一篇文章。
pageRouter.route('/article/:id', async (req) => {
  await destroyEditor()
  try {
    await loadArticleDetail(req.params.id)
  } catch (error) {
    console.error('[详情读取失败]:', error.response?.data || error)
    document.querySelector('.blog-container').textContent = '文章读取失败，请返回首页重试。'
  }
})

//编辑的时候处理发表, 要提交
export async function handleEditorAction(active) {
  const editor = editorControl.editor
  if (!editor) return pageRouter.go('/write', { routeName: 'write' })

  if (active === 'clean') {
    editor.txt.clear()
    new Message('正文已清空').info()
    return
  }
  //提交锁
  if (active !== 'submit' || submittingArticle) return

  const title = document.querySelector('.blog-write--title').value.trim()
  const column = document.querySelector('.blog-write--column')?.value
  const coverFile = document.querySelector('.blog-write--cover').files[0]
  const body = editor.txt.html()
  const hasImage = /<img\b/i.test(body)
  const firstBodyImageURL = getFirstImageURL(body)

  if (!title) return new Message('请先填写文章标题').warning()
  if (!editingArticleId && !column) return new Message('请选择文章分类').warning()
  if (!editor.txt.text().trim() && !hasImage) return new Message('文章内容不能为空').warning()

  //占锁
  submittingArticle = true
  try {
    let cover
    //封面是图片, 不属于editor内部
    if (coverFile) {
      const formData = new FormData()
      formData.append('file', coverFile)
      const uploadResult = await Http({ type: 'uploadArticleImage', data: formData })
      cover = uploadResult.fileURL
      console.log('[封面上传成功]:', cover)
    } else if (!editingArticleId) {
      // 只对新文章自动取正文首图；编辑文章时没有新封面就保留旧封面
      cover = firstBodyImageURL || undefined
      if (cover) console.log('[正文首图作为封面]:', cover)
    }

    const data = { title, body, ...(cover ? { cover } : {}) }
    const article = editingArticleId
      ? await Http({ //编辑, put
        type: 'updateArticle',
        data: { ...data, id: editingArticleId }
      })
      : await Http({
        type: 'postArticle',
        data: { ...data, column }
      })

    const savedArticleId = editingArticleId || String(article._id)
    const wasEditing = Boolean(editingArticleId)
    editingArticleId = null
    console.log('[文章保存成功] ID:', savedArticleId)
    new Message(wasEditing ? '文章修改成功' : '文章发表成功').success()
    pageRouter.go('/article/' + encodeURIComponent(savedArticleId), {
      routeName: 'article', id: savedArticleId
    })
  } catch (error) {
    // Http 已显示后端错误，保留编辑器供用户修改或重新登录后重试
    console.error('[文章发表失败]:', error.response?.data || error)
  } finally {
    submittingArticle = false
  }
}

pageRouter.route('/editor/:active', (req) => handleEditorAction(req.params.active))

pageRouter.route('*', () => {
  pageRouter.go('/index', { routeName: 'index' })
})

export default pageRouter
