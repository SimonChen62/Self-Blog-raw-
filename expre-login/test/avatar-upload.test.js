const assert = require('node:assert/strict')
const { test } = require('node:test')
const express = require('express')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const config = require('../config')

test('avatar uploads accept one image without a browser uid and clean up invalid uploads', async () => {
  const originalPath = config.uploadPath
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'd32-avatar-test-'))
  config.uploadPath = directory
  const app = express()
  app.use((req, res, next) => { req.auth = { _id: 'current-user' }; next() })
  app.use('/upload', require('../routes/upload'))
  app.use(require('../middleware/error'))
  const server = await new Promise(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener))
  })
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZK0AAAAASUVORK5CYII=', 'base64')
  async function upload(files, classify = 'user') {
    const data = new FormData()
    for (const file of files) data.append('file', new Blob([file.body], { type: file.type }), file.name)
    const response = await fetch(`http://127.0.0.1:${server.address().port}/upload/${classify}`, { method: 'POST', body: data })
    return { status: response.status, body: await response.json() }
  }
  const image = { body: png, type: 'image/png', name: 'avatar.png' }
  try {
    const success = await upload([image])
    assert.equal(success.status, 201, JSON.stringify(success.body))
    assert.match(success.body.data.fileURL, /\/user\/[^/]+\.png$/)
    assert.deepEqual(await fs.readFile(path.join(directory, 'user', success.body.data.filename)), png)
    const existing = (await fs.readdir(path.join(directory, 'user'))).sort()
    assert.equal((await upload([{ ...image, body: Buffer.alloc(config.maxFileSize + 1) }])).status, 422)
    assert.equal((await upload([{ body: '<script>bad</script>', type: 'text/html', name: 'bad.html' }])).status, 422)
    assert.equal((await upload([{ ...image, body: '<html>fake image</html>' }])).status, 422)
    assert.equal((await upload([image, image])).status, 422)
    assert.deepEqual((await fs.readdir(path.join(directory, 'user'))).sort(), existing)
    assert.equal((await upload([image, image], 'article')).body.data.fileURLS.length, 2)
  } finally {
    await new Promise(resolve => server.close(resolve))
    config.uploadPath = originalPath
    assert.ok(path.basename(directory).startsWith('d32-avatar-test-'))
    await fs.rm(directory, { recursive: true, force: true })
  }
})
