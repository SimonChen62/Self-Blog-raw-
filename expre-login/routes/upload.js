/*
 * @Author: SimonChen62 430395359@qq.com
 * @Date: 2026-11-18 20:33:17
 * @LastEditors: SimonChen62 430395359@qq.com
 * @LastEditTime: 2026-11-30 23:15:13
 * @FilePath: \d32\expre-login\routes\upload.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
const express = require('express')
const assert = require('http-assert')
const createError = require('http-errors')
const fs = require('node:fs')
const path = require('node:path')
const multer = require('multer')
const { randomUUID } = require('node:crypto')
const { uploadPath, uploadURL, maxFileSize } = require('../config')

const router = express.Router()

const FILE_TYPES = {
  user: 'user',
  article: 'article'
}

const AVATAR_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp'
}

//验证文件上传类别
function validateClassification(req, res, next) {
  const fileType = FILE_TYPES[String(req.params.classify || '').trim()]
  if (!fileType) return next(createError(400, '文件上传分类不正确'))

  req.fileType = fileType
  return next()
}

//读文件/图片
const storage = multer.diskStorage({
  destination(req, file, callback) {
    const filePath = path.join(uploadPath, req.fileType)
    fs.mkdirSync(filePath, { recursive: true })
    callback(null, filePath)
  },
  filename(req, file, callback) {
    if (req.fileType === 'user') {
      return callback(null, `${randomUUID()}${AVATAR_TYPES[file.mimetype]}`)
    }
    const { name, ext } = path.parse(file.originalname)
    callback(null, `${name}_${Date.now()}${ext}`)
  }
})

const upload = multer({
  storage,
  fileFilter(req, file, callback) {
    if (req.fileType === 'user' && !AVATAR_TYPES[file.mimetype]) {
      return callback(createError(422, '头像只支持 JPG、PNG、GIF、WebP 图片'))
    }
    callback(null, true)
  },
  limits: {
    fileSize: maxFileSize,
    files: 5
  }
})

function receiveFiles(req, res, next) {
  // 头像一次一张；文章上传保持原来的多图协议。
  const receive = req.fileType === 'user' ? upload.single('file') : upload.any()
  receive(req, res, error => {
    if (error?.code === 'LIMIT_UNEXPECTED_FILE') {
      return next(createError(422, '头像请使用 file 字段上传一张图片'))
    }
    if (req.file) req.files = [req.file]
    next(error)
  })
}

function isAvatarImage(buffer, type) {
  if (type === 'image/png') return buffer.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
  if (type === 'image/jpeg') return buffer.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))
  if (type === 'image/gif') return /^GIF8[79]a/.test(buffer.toString('ascii', 0, 6))
  return type === 'image/webp' && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP'
}

router.post('/:classify', validateClassification, receiveFiles, async (req, res, next) => {
  try {
    assert(req.files?.length, 422, '必须上传文件')

    if (req.fileType === 'user') {
      // 登录身份已由 access 中间件验证；上传只返回 URL，保存资料时才绑定用户。
      assert(req.auth?._id, 401, '请先登录')
      const file = req.files[0]
      const buffer = await fs.promises.readFile(file.path)
      assert(isAvatarImage(buffer, file.mimetype), 422, '头像文件不是有效的图片格式')
    }

    const fileURLS = req.files.map(({ filename }) => {
      return `${uploadURL}/${req.fileType}/${filename}`
    })

    return res.status(201).json({
      message: '上传成功',
      data: {
        // 保留单文件调用需要的字段，封面上传仍然读取 fileURL。
        filename: req.files[0].filename,
        fileURL: fileURLS[0],
        fileURLS
      }
    })
  } catch (error) {
    await Promise.all(
      (req.files || []).map(({ path: filePath }) =>
        fs.promises.unlink(filePath).catch(() => { })
      )
    )
    return next(error)
  }
})

module.exports = router
