const assert = require('node:assert/strict')
const test = require('node:test')
const { busRouter } = require('../routes/bus')
const Article = require('../models/Article')
const Column = require('../models/Column')
const Comment = require('../models/Comment')

const listRoute = busRouter.stack
  .find(layer => layer.route?.path === '/' && layer.route.methods.get)
  .route.stack[0].handle

async function queryArticles(query) {
  const calls = {}
  const model = {
    modelName: 'Article',
    countDocuments(filter) { calls.countFilter = filter; return 2 },
    find(filter) {
      calls.filter = filter
      return {
        sort(value) { calls.sort = value; return this },
        select() { return this }, populate() { return this },
        skip(value) { calls.skip = value; return this },
        limit(value) { calls.limit = value; return this },
        async exec() { return [] }
      }
    }
  }
  await listRoute({ Model: model, query, params: { resource: 'articles' } }, {
    status() { return this }, json(value) { calls.response = value }
  }, error => { throw error })
  return calls
}

test('article keyword searches title OR body and keeps category; newest first', async () => {
  const calls = await queryArticles({ q: '  Node  ', column: 'category-id', page: '2', size: '1' })
  assert.equal(calls.filter.column, 'category-id')
  assert.equal(calls.filter.q, undefined)
  assert.equal(calls.filter.$or[0].title.$regex.test('Learning NODE'), true)
  assert.equal(calls.filter.$or[1].body.$regex.test('<p>node basics</p>'), true)
  assert.deepEqual(calls.countFilter, calls.filter)
  assert.deepEqual(calls.sort, { _id: -1 })
  assert.equal(calls.skip, 1)
  assert.equal(calls.limit, 1)
})

test('search treats C++ and brackets as literal text, not a regular expression', async () => {
  const { filter } = await queryArticles({ q: 'C++ [入门]' })
  const regex = filter.$or[0].title.$regex
  assert.equal(regex.test('C++ [入门]'), true)
  assert.equal(regex.test('CCC 入门'), false)
})

test('blank keyword means all articles; JSON query is still supported', async () => {
  const blank = await queryArticles({ q: '  ' })
  assert.deepEqual(blank.filter, {})
  const nested = await queryArticles({ query: JSON.stringify({ q: 'Node', column: 'category-id' }) })
  assert.equal(nested.filter.column, 'category-id')
  assert.equal(nested.filter.$or.length, 2)
})

test('date getters affect JSON output while MongoDB keeps Date values', () => {
  const date = new Date(2026, 11, 6, 10, 5, 9)
  for (const Model of [Article, Column, Comment]) {
    const doc = new Model({ date })
    assert.ok(doc.get('date', null, { getters: false }) instanceof Date)
    assert.equal(doc.toJSON().date, '2026年12月06日 10:05:09')
    assert.equal(doc.toObject().date, '2026年12月06日 10:05:09')
  }
})
