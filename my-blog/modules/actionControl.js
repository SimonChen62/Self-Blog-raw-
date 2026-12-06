import Http from './Http.js'
import ModelPop from '../public/js/modelControl.js'
import Router, {
  handleArticleSearch,
  handleCommentSubmit,
  handleCreateColumn,
  handleEditorAction,
  handleProfileSubmit
} from './routeControl.js'
import modelFrame from '../template/modelFrame.hbs'
import Message from './message.js'
import store from 'store'
import RegExpVerify from './validate.js'

const userIdKey = 'blog-userId'

function avatarError(file) {
  if (!file) return ''
  if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type)) {
    return '头像只支持 JPG、PNG、GIF、WebP 图片'
  }
  return file.size > 100 * 1024 ? '头像不能超过 100 KiB，请换一张小图' : ''
}

// 登录、注册成功后的业务处理
const RES_HANDLE = {
  login(result) {
    console.log('[登录成功，用户 ID]:', result.userId)
    store.set(userIdKey, result.userId)
    new Message('登录成功').success()

    // Http 响应拦截器已经把 token 存进 store
    Router.go('/user', {
      routeName: 'user'
    })
  },

  register(result) {
    console.log('[注册成功，用户 ID]:', result.userId)
    store.set(userIdKey, result.userId)
    new Message('注册成功，已登录').success()

    Router.go('/user', {
      routeName: 'user'
    })
  }
}

export default class Action {
  constructor() {
    this.model = new ModelPop({
      hbsTempl: modelFrame,

      successCallback: (formResult) => {
        this.submitForm(formResult)
      }
    })

    this.modalAgency()
    this.formAgency()
    this.profileAgency()
    this.routeAgency()
    this.searchAgency()
    this.init()
  }

  // 启动初始路由
  init() {
    // 刷新时保留详情路径，直接访问时才进入首页。
    const path = window.location.hash.slice(1) || '/index'
    const routeName = path.startsWith('/article/')
      ? 'article'
      : path.startsWith('/column/')
        ? 'column'
        : path.replace(/^\//, '')
    Router.go(path, { routeName })
  }

  //搜索功能
  searchAgency() {
    const search = input => {
      handleArticleSearch(input.value)
      input.blur()
    }
    // 事件委托：焦点在搜索框中时，按回车才搜索；输入中文选字时不提交。
    $(document).on('keydown', '[data-input="articles"]', e => {
      if (e.key !== 'Enter' || e.originalEvent?.isComposing) return
      e.preventDefault()
      search(e.currentTarget)
    })
    $(document).on('click', '[data-submit="articles"]', () => {
      search(document.querySelector('[data-input="articles"]'))
    })
  }

  // 登录、注册弹窗
  modalAgency() {
    $('body').on('click', 'a[data-modal]', (e) => {
      const modalType = $(e.currentTarget).data('modal')

      if (!modalType) return

      this.model.render(modalType)
    })

    // 弹窗关闭、提交
    $('body').on('click', 'button[data-btn-target]', (e) => {
      e.preventDefault()

      const targetName = $(e.currentTarget).data('btn-target')

      if (typeof this.model[targetName] === 'function') {
        this.model[targetName]()
      }
    })
  }

  // 表单输入框失焦时清除错误提示
  formAgency() {
    $('body').on('submit', '.blog-modal form', (e) => {
      e.preventDefault()
      this.model.confirm()
    })

    $('body').on('blur', '.blog-modal input', (e) => {
      const field = e.currentTarget.name

      this.model.wrap
        .find(`[data-error-for="${field}"]`)
        .text('')
    })
  }

  // 个人信息：选图只做预览，提交时才上传并保存头像 URL。
  profileAgency() {
    $(document).on('change', '[data-avatar-input]', e => {
      const input = e.currentTarget
      const form = input.closest('form')
      const preview = form.querySelector('[data-avatar-preview]')
      const file = input.files[0]
      preview.dataset.originalSrc ||= preview.src
      delete form.dataset.uploadedAvatar
      const error = avatarError(file)
      form.querySelector('[data-avatar-error]').textContent = error
      if (error || !file) {
        input.value = ''
        preview.src = preview.dataset.originalSrc
        return
      }
      // 本地预览的 data URL 不发给后端；真正保存的是上传接口返回的 URL。
      const reader = new FileReader()
      reader.onload = () => {
        if (form.isConnected && input.files[0] === file) preview.src = reader.result
      }
      reader.readAsDataURL(file)
    })

    $(document).on('submit', '[data-profile-form]', async e => {
      e.preventDefault()
      if (this.savingProfile) return
      const form = e.currentTarget
      const result = new RegExpVerify(form).verify()
      $(form).find('[data-error-for]').text('')
      if (!result.valid) {
        for (const [field, message] of Object.entries(result.errors)) {
          $(form).find(`[data-error-for="${field}"]`).text(message)
        }
        return
      }
      const fileInput = form.querySelector('[data-avatar-input]')
      const file = fileInput.files[0]
      const error = avatarError(file)
      if (error) {
        form.querySelector('[data-avatar-error]').textContent = error
        return
      }
      this.savingProfile = true
      const button = form.querySelector('[type="submit"]')
      button.disabled = true
      fileInput.disabled = true
      try {
        const data = {
          nikname: result.values.nikname.trim(),
          email: form.elements.email.value.trim(),
          signature: result.values.signature.trim()
        }
        if (file) {
          // 若资料保存失败，重试时复用这张图的 URL，避免重复上传。
          if (!form.dataset.uploadedAvatar) {
            const formData = new FormData()
            formData.append('file', file)
            const uploaded = await Http({ type: 'uploadAvatar', data: formData })
            form.dataset.uploadedAvatar = uploaded.fileURL
          }
          data.avatar = form.dataset.uploadedAvatar
        }
        await handleProfileSubmit(data)
      } catch (error) {
        console.error('[头像上传失败]:', error.response?.data || error)
      } finally {
        button.disabled = false
        fileInput.disabled = false
        this.savingProfile = false
      }
    })
  }

  // 提交登录或注册
  async submitForm({ type, values }) {
    if (this.submitting) return
    this.submitting = true
    this.model.wrap.find('[data-btn-target="confirm"]').prop('disabled', true)
    try {
      const result = await Http({
        type,
        data: values
      })

      if (RES_HANDLE[type]) {
        RES_HANDLE[type](result)
      }

      this.model.close()
    } catch (error) {
      console.error('[请求失败]:', error)

      if (error.response?.data) {
        console.error('[后端错误信息]:', error.response.data)
      }
    } finally {
      this.submitting = false
      this.model.wrap.find('[data-btn-target="confirm"]').prop('disabled', false)
    }
  }

  // 页面路由点击文章卡片, 去跳转读取, 去给后续拿到body后渲染
  routeAgency() {
    $(document).on('submit', '.blog-comment--form', (e) => {
      e.preventDefault()
      const form = e.currentTarget
      handleCommentSubmit({
        aid: form.dataset.aid,
        content: form.querySelector('[name="content"]').value
      })
    })

    $(document).on('submit', '[data-column-form]', (e) => {
      e.preventDefault()
      const form = e.currentTarget
      handleCreateColumn(form.querySelector('[name="columnName"]').value)
      form.reset()
    })

    document.addEventListener('error', (e) => {
      if (!e.target.matches?.('img[data-fallback-src]')) return
      if (e.target.classList.contains('blog-comment--avatar-fallback')) return
      e.target.src = e.target.dataset.fallbackSrc
      e.target.classList.add('blog-comment--avatar-fallback')
    }, true)

    $(document).on('click', 'a[data-router]', (e) => {
      e.preventDefault()

      const routeName = $(e.currentTarget).data('router')
      // 保存和清空是按钮操作，不能依赖 hash 改变，否则失败后无法原地重试。
      if (routeName === 'editor/submit' || routeName === 'editor/clean') {
        return handleEditorAction(routeName.split('/')[1])
      }

      const id = $(e.currentTarget).data('id')
      const columnId = $(e.currentTarget).data('column-id')
      const path = routeName === 'article' && id
        ? `/article/${encodeURIComponent(id)}`
        : routeName === 'editArticle' && id
          ? `/edit-article/${encodeURIComponent(id)}`
        : routeName === 'column' && id
          ? `/column/${encodeURIComponent(id)}`
        : routeName === 'write' && columnId
          ? `/write?column=${encodeURIComponent(columnId)}`
        : `/${routeName}`

      Router.go(path, {
        routeName,
        id
      })
    })
  }
}
