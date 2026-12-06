const userStatuses = Object.freeze({
  USER_ADD: Object.freeze({ state: '200', code: '4010', msg: '用户注册成功' }),
  USER_TRIM: Object.freeze({ state: '400', code: '4012', msg: '用户名或密码不能为空' }),
  USER_DR: Object.freeze({ state: '409', code: '4016', msg: '用户已存在' }),
  USER_NOF: Object.freeze({ state: '404', code: '4017', msg: '用户不存在' }),
  USER_FOND: Object.freeze({ state: '200', code: '4013', msg: '用户查询成功' }),
  USER_INN: Object.freeze({ state: '200', code: '4020', msg: '账号密码验证成功' }),
  USER_LOGIN: Object.freeze({ state: '200', code: '4021', msg: '登录成功' }),
  USER_FERR: Object.freeze({ state: '500', code: '4099', msg: '用户查询错误' }),
  USER_WRPD: Object.freeze({ state: '401', code: '4100', msg: '密码错误' })
});

function getUserStatus(tag, extra = {}) {
  const status = userStatuses[tag];

  if (!status) {
    throw new Error(`未知的用户状态: ${tag}`);
  }

  return { ...status, tag, ...extra };
}

module.exports = { getUserStatus };
