const Article = require('../models/Article')
const Column = require('../models/Column')

// 创建子资源后，维护父资源上的反向 ID 数组。
module.exports = {
  Comment: {
    refField: 'aid',
    parentModel: Article,
    parentUpdate: (id) => ({
      $push: { comments: id },
      $inc: { comment_num: 1 }
    })
  },
  Article: {
    refField: 'column',
    parentModel: Column,
    parentUpdate: (id) => ({ $push: { aids: id } })
  }
}
