const assert = require('node:assert/strict')
const test = require('node:test')
const userRouter = require('../routes/user')
const User = require('../models/User')
const Article = require('../models/Article')
const Column = require('../models/Column')

const handler = method => userRouter.stack.find(layer => layer.route?.methods[method]).route.stack[0].handle

async function call(method, req) {
  const result = {}
  await handler(method)(req, {
    status(code) { result.status = code; return this },
    json(body) { result.body = body; return body }
  }, error => { result.error = error })
  return result
}

test('GET /user uses JWT identity and returns public fields and personal counts', async () => {
  const original = [User.findById, Article.countDocuments, Column.countDocuments]
  User.findById = async id => {
    assert.equal(id, 'current-user')
    return { toObject: () => ({ _id: id, username: 'test62', password: 'secret', signature: 'hello' }) }
  }
  Article.countDocuments = async query => { assert.deepEqual(query, { author: 'current-user' }); return 3 }
  Column.countDocuments = async query => { assert.deepEqual(query, { uid: 'current-user' }); return 2 }
  try {
    const result = await call('get', { auth: { _id: 'current-user' }, query: { _id: 'other-user' } })
    assert.equal(result.error, undefined)
    assert.equal(result.body.data.password, undefined)
    assert.equal(result.body.data.signature, 'hello')
    assert.equal(result.body.data.articleCount, 3)
    assert.equal(result.body.data.columnCount, 2)
  } finally {
    [User.findById, Article.countDocuments, Column.countDocuments] = original
  }
})

test('PUT /user ignores browser identity, username and password; validates allowed changes', async () => {
  const original = User.findByIdAndUpdate
  let update
  User.findByIdAndUpdate = async (id, data, options) => {
    assert.equal(id, 'current-user')
    assert.equal(options.runValidators, true)
    assert.equal(options.new, true)
    update = data
    return { toObject: () => ({ _id: id, nikname: '新昵称' }) }
  }
  try {
    const result = await call('put', {
      auth: { _id: 'current-user' },
      body: { _id: 'other-user', username: 'changed', password: 'plaintext', nikname: '新昵称', signature: '学习Node', email: 'new@example.com' }
    })
    assert.equal(result.error, undefined)
    assert.deepEqual(update, { $set: { nikname: '新昵称', email: 'new@example.com', signature: '学习Node' } })
    const cleared = await call('put', { auth: { _id: 'current-user' }, body: { email: '' } })
    assert.equal(cleared.error, undefined)
    assert.deepEqual(update.$unset, { email: 1 })
    const invalid = await call('put', { auth: { _id: 'current-user' }, body: { signature: { $gt: '' } } })
    assert.equal(invalid.error.status, 400)
  } finally {
    User.findByIdAndUpdate = original
  }
})

test('profile handlers require authentication; user model retains signature', async () => {
  for (const method of ['get', 'put']) {
    const result = await call(method, { body: { nikname: '测试' } })
    assert.equal(result.error.status, 401)
  }
  const user = new User({ signature: '正在学习Node' })
  assert.equal(user.toObject().signature, '正在学习Node')
})

test('profile update persists avatar URL for JWT user and rejects non-HTTP addresses', async () => {
  const original = User.findByIdAndUpdate
  User.findByIdAndUpdate = async (id, update) => {
    assert.equal(id, 'current-user')
    assert.equal(update.$set.avatar, 'http://127.0.0.1:3000/user/avatar.png')
    return { toObject: () => ({ _id: id, avatar: update.$set.avatar }) }
  }
  try {
    const result = await call('put', {
      auth: { _id: 'current-user' }, body: { avatar: 'http://127.0.0.1:3000/user/avatar.png' }
    })
    assert.equal(result.error, undefined)
    assert.equal(result.body.data.avatar, 'http://127.0.0.1:3000/user/avatar.png')
    const bad = await call('put', { auth: { _id: 'current-user' }, body: { avatar: 'data:text/html,bad' } })
    assert.equal(bad.error.status, 400)
  } finally {
    User.findByIdAndUpdate = original
  }
})
