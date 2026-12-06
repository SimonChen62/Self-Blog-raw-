const assert = require('node:assert/strict')
const test = require('node:test')
const { busRouter } = require('../routes/bus')
const Article = require('../models/Article')
const Comment = require('../models/Comment')

test('comment creation uses the authenticated user instead of browser uid', async () => {
  const postRoute = busRouter.stack
    .find(layer => layer.route?.path === '/' && layer.route.methods.post)
    .route.stack[0].handle
  const originalCreate = Comment.create
  const originalFindArticle = Article.findById
  const originalUpdateArticle = Article.findByIdAndUpdate
  let createdComment
  let parentUpdate
  let responseBody

  Comment.create = async data => {
    createdComment = data
    return { _id: 'comment-id', ...data }
  }
  Article.findById = async id => id === 'article-id' ? { _id: id } : null
  Article.findByIdAndUpdate = async (id, update) => {
    parentUpdate = { id, update }
    return { _id: id }
  }

  try {
    await postRoute({
      Model: Comment,
      params: { resource: 'comments' },
      baseUrl: '/api/rest/comments',
      body: { content: 'hello', aid: 'article-id', uid: 'attacker-id' },
      auth: { _id: 'authenticated-user-id' }
    }, {
      status(code) { this.statusCode = code; return this },
      json(body) { responseBody = body; return body }
    }, error => { throw error })

    assert.equal(createdComment.uid, 'authenticated-user-id')
    assert.equal(createdComment.aid, 'article-id')
    assert.equal(parentUpdate.id, 'article-id')
    assert.deepEqual(parentUpdate.update, {
      $push: { comments: 'comment-id' },
      $inc: { comment_num: 1 }
    })
    assert.equal(responseBody.data.uid, 'authenticated-user-id')
  } finally {
    Comment.create = originalCreate
    Article.findById = originalFindArticle
    Article.findByIdAndUpdate = originalUpdateArticle
  }
})
