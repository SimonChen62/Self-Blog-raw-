const mongoose = require('mongoose')

const schema = new mongoose.Schema({
  content: {
    type: String,
    required: [true, '公钥内容必填']
  },
  date: {
    type: Date,
    default: Date.now
  }
})

module.exports = mongoose.model('Key', schema)
