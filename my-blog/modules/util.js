export function formatDate(value) {
  // 今天后端已格式化；兼容此前接口返回的 ISO 日期。
  if (typeof value === 'string' && /^\d{4}年\d{2}月\d{2}日/.test(value)) return value
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}年${month}月${day}日`
}

export function formatArticle(article) {
  // 摘要只取文
  const element = document.createElement('div')
  element.innerHTML = article.body || ''
  const text = element.textContent.trim()
  return {
    ...article,
    date: formatDate(article.date),
    summary: text.slice(0, 60) + (text.length > 60 ? '…' : ''),
    authorName: article.author?.nikname || article.author?.username || '匿名作者'
  }
}
