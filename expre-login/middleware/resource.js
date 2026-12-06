const createError = require('http-errors')
const { classify } = require('inflection')

const models = {
  User: require('../models/User'),
  Article: require('../models/Article'),
  Column: require('../models/Column'),
  Comment: require('../models/Comment'),
  Key: require('../models/Key')
}

module.exports = () => (req, res, next) => {
  const modelName = classify(req.params.resource)
  const Model = models[modelName]

  if (!Model) return next(createError(404, '资源不存在'))

  req.Model = Model
  return next()
}
