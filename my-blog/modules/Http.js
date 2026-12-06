/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-10-21 14:26:22
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-27 18:59:56
 * @FilePath: \d32\my-blog\modules\Http.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import axios from 'axios'
import store from 'store'
import JSEncrypt from 'jsencrypt'
import Message from './message.js'

const BASEURL = 'http://127.0.0.1:3000'

const TIMEOUT = 3000
const pubKeyName = 'blog-publicKey'
const tokenName = "blog-stamp"

//映射到后端请求路径
const REQUEST_MAP = {
  'register': {
    withToken: false,
    url: '/admin/register',
    method: 'POST',
    encrData: 'password'
  },
  'login': {
    withToken: false,
    url: '/admin/login',
    method: 'POST',
    encrData: 'password'
  },
  'user': {
    withToken: true,
    url: '/',
    method: 'POST'
  },
  'getUserInfo': {
    withToken: true,
    url: '/user',
    method: 'GET'
  },
  'putUserInfo': {
    withToken: true,
    url: '/user',
    method: 'PUT'
  },
  'columns': {
    withToken: false,
    url: '/api/rest/columns',
    method: 'GET'
  },
  'column': {
    withToken: false,
    url: data => `/api/rest/columns/${encodeURIComponent(data.id)}`,
    method: 'GET'
  },
  'postColumn': {
    withToken: true,
    url: '/api/rest/columns',
    method: 'POST'
  },
  'articles': {
    withToken: false,
    url: '/api/rest/articles',
    method: 'GET'
  },
  'postArticle': {
    withToken: true,
    url: '/api/rest/articles',
    method: 'POST'
  },
  'postComment': {
    withToken: true,
    url: '/api/rest/comments',
    method: 'POST'
  },
  'updateArticle': { //编辑文章
    withToken: true,
    url: data => `/api/rest/articles/${encodeURIComponent(data.id)}`,
    method: 'PUT'
  },
  'article': {
    withToken: false,
    url: data => `/api/rest/articles/${encodeURIComponent(data.id)}`,
    method: 'GET'
  },
  'uploadArticleImage': {
    withToken: true,
    url: '/upload/article',
    method: 'POST'
  },
  'uploadAvatar': {
    withToken: true,
    url: '/upload/user',
    method: 'POST'
  },
  'pubKey': {
    withToken: false,
    url: '/getpublickey',
    method: 'POST'
  }
}

function encrypt(publicKey, value) {
  let encrypt = new JSEncrypt();
  encrypt.setPublicKey(publicKey);
  return encrypt.encrypt(value)
}

axios.defaults.baseURL = BASEURL //全局配置
const request = axios.create({ timeout: TIMEOUT })

async function getPubKey() {
  let key = store.get(pubKeyName)

  if (typeof key === 'string' && key && key !== 'undefined' && key !== 'null') {
    return key
  }

  // 公钥请求独立发送，避免在登录/注册请求拦截器内再次经过自身。
  const response = await axios.post(`${BASEURL}${REQUEST_MAP.pubKey.url}`)
  key = response.data.data
  store.set(pubKeyName, key)
  return key
}

// 所有请求共用一个 Axios 实例和一组拦截器。
request.interceptors.request.use(async (config) => {
  const requestMeta = config.requestMeta || {}

  if (requestMeta.withToken) {
    const token = store.get(tokenName)
    if (!token) throw new Error('当前请求需要登录 token')
    config.headers.Authorization = `Bearer ${token}`
  }

  const { encrData } = REQUEST_MAP[requestMeta.type] || {}
  if (encrData && config.data && encrData in config.data) {
    const publicKey = await getPubKey()
    const encryptedValue = encrypt(publicKey, config.data[encrData])
    if (!encryptedValue) throw new Error('密码加密失败')

    config.data = {
      ...config.data,
      [encrData]: encryptedValue
    }
  }

  return config
}, error => Promise.reject(error))

request.interceptors.response.use((response) => {
  const requestMeta = response.config.requestMeta || {}
  const body = response.data

  if (requestMeta.type === 'login' || requestMeta.type === 'register') {
    const token = body.data?.token
    if (token) store.set(tokenName, token)
  }

  return body.data
}, (error) => {
  const requestMeta = error.config?.requestMeta || {}
  if (error.response?.status === 401 && requestMeta.withToken) {
    store.remove(tokenName)
  }
  if (!requestMeta.silent) {
    new Message(error.response?.data?.message || error.message || '请求失败').danger()
  }
  return Promise.reject(error)
})

export default async function Http({ type = 'user', data = {}, callback, silent = false } = {}) {
  const config = REQUEST_MAP[type]
  if (!config) throw new Error(`未知的请求类型: ${type}`)

  const url = typeof config.url === 'function' ? config.url(data) : config.url
  const method = config.method.toLowerCase()
  const requestConfig = {
    method,
    url,
    requestMeta: {
      type,
      withToken: config.withToken,
      silent
    }
  }

  if (method === 'get') {
    if (type !== 'article') requestConfig.params = data
  } else {
    requestConfig.data = data
  }

  if (config.withToken && !store.get(tokenName)) {
    if (!silent) new Message('当前请求需要登录，请先登录').warning()
    throw new Error('当前请求需要登录 token')
  }

  const result = await request(requestConfig)
  callback?.(result)
  return result
}
