const express = require('express')
const createError = require('http-errors')
const assert = require('http-assert')
const { pagination } = require('../core/util/util')
const POPULATE_MAP = require('../plugins/POPULATE_MAP')
const POP_POST_MAP = require('../plugins/POP_POST_MAP')
const POP_GET_MAP = require('../plugins/POP_GET_MAP')
const POP_PUT_MAP = require('../plugins/POP_PUT_MAP')
const router = express.Router()

function sendSuccess(res, status, message, data) {
  return res.status(status).json({ message, data })
}

function serializeResource(req, value) {
  if (value == null) return value

  if (Array.isArray(value)) {
    return value.map(item => serializeResource(req, item))
  }

  const data = typeof value.toObject === 'function' ? value.toObject() : { ...value }
  const resourceName = String(req.params.resource || req.baseUrl.split('/').pop()).toLowerCase()
  const isUser = req.Model.modelName === 'User' || resourceName === 'users'

  if (isUser) {
    delete data.password
    delete data.pwd
    delete data.user_pwd
  }

  return data
}

function parsePositiveInteger(value, fallback, fieldName) {
  if (value === undefined) return fallback

  const number = Number(value)
  if (!Number.isInteger(number) || number < 1) {
    throw createError(400, `${fieldName}必须是大于0的整数`)
  }

  return number
}

function parseObject(value, fallback, fieldName) {
  if (value === undefined) return fallback

  try {
    const parsed = typeof value === 'string' ? JSON.parse(value) : value
    if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') {
      throw new TypeError()
    }
    return parsed
  } catch (error) {
    throw createError(400, `${fieldName}必须是JSON对象`)
  }
}

//搜索
router.get('/', async (req, res, next) => {
  try {
    const { page, size, dis, query, options, ...filters } = req.query
    const conditions = { ...parseObject(query, filters, 'query') }
    if (req.Model.modelName === 'Article') {
      // q 是搜索参数，不是 Article 模型的字段。
      const { q } = conditions
      delete conditions.q
      assert(q === undefined || typeof q === 'string', 400, 'q必须是字符串')
      if (q?.trim()) {
        const keyword = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        const regexp = new RegExp(keyword, 'i')
        conditions.$or = [
          { title: { $regex: regexp } },
          { body: { $regex: regexp } }
        ]
      }
    }
    const result = await pagination({
      model: req.Model,
      query: conditions,
      options: parseObject(options, {}, 'options'),
      // 列表卡片也需要作者昵称，不能只返回 author 的 ID。
      populate: req.Model.modelName === 'Article'
        ? [{ path: 'author', select: 'username nikname' }]
        : [],
      page: parsePositiveInteger(page, 1, 'page'),
      size: parsePositiveInteger(size, 100, 'size'),
      dis: parsePositiveInteger(dis, 8, 'dis')
    })

    result.list = serializeResource(req, result.list)

    return sendSuccess(res, 200, '查询成功', result)
  } catch (error) {
    return next(error)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const resourceData = { ...req.body }

    // 作者身份来自 JWT，不能信任浏览器提交的 author 字段。
    if (req.Model.modelName === 'Article') {
      resourceData.author = req.auth._id
    }
    if (req.Model.modelName === 'Column') {
      resourceData.uid = req.auth._id
    }
    if (req.Model.modelName === 'Comment') {
      resourceData.uid = req.auth._id
    }

    const relation = POP_POST_MAP[req.Model.modelName]
    const parentId = relation && resourceData[relation.refField]

    if (relation) {
      assert(parentId, 422, `${relation.refField} 必填`)
      const parent = await relation.parentModel.findById(parentId)
      assert(parent, 404, `${relation.refField} 对应的资源不存在`)
    }

    const item = await req.Model.create(resourceData)

    if (relation) {
      await relation.parentModel.findByIdAndUpdate(
        parentId,
        relation.parentUpdate(item._id)
      )
    }

    return sendSuccess(res, 201, '创建成功', serializeResource(req, item))
  } catch (error) {
    return next(error)
  }
})

//查询联动
router.get('/:id', async (req, res, next) => {
  try {
    let query = req.Model.findById(req.params.id)
    const populates = POPULATE_MAP[req.Model.modelName]

    if (populates && typeof query.populate === 'function') {
      query = query.populate(populates)
    }

    const item = typeof query.exec === 'function' ? await query.exec() : await query
    if (!item) return next(createError(404, '资源不存在'))

    // 按配置执行详情查询后的联动，例如文章浏览量加一(暂时)
    const getAction = POP_GET_MAP[req.Model.modelName]
    if (getAction) {
      await req.Model[getAction.queryAct](
        req.params.id,
        getAction.options()
      )
    }

    return sendSuccess(res, 200, '查询成功', serializeResource(req, item))
  } catch (error) {
    return next(error)
  }
})

//修改(验证)
router.put('/:id', async (req, res, next) => {
  try {
    const rule = POP_PUT_MAP[req.Model.modelName]
    assert(rule, 403, '该资源不允许修改')

    const current = await req.Model.findById(req.params.id)
    assert(current, 404, '资源不存在')
    assert(
      current[rule.authField] && String(current[rule.authField]) === req.auth._id,
      403,
      '只能修改自己的资源'
    )

    const updateData = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => rule.revisable.includes(key))
    )
    assert(Object.keys(updateData).length > 0, 400, '没有允许修改的字段')

    if (req.Model.modelName !== 'User') updateData.date = new Date()

    const item = await req.Model.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      { new: true, runValidators: true }
    )
    if (!item) return next(createError(404, '资源不存在'))
    return sendSuccess(res, 200, '更新成功', serializeResource(req, item))
  } catch (error) {
    return next(error)
  }
})

router.delete('/:id', async (req, res, next) => {
  try {
    const item = await req.Model.findByIdAndDelete(req.params.id)
    if (!item) return next(createError(404, '资源不存在'))
    return res.status(204).end()
  } catch (error) {
    return next(error)
  }
})

module.exports = { busRouter: router }
