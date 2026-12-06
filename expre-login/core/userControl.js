const { decrypt } = require('../util/util');
const fs = require('fs').promises;
const { userPath } = require('../config');
const { getUserStatus } = require('./statusMap');

async function getUsers() {
  const contents = await fs.readFile(userPath, 'utf8');
  const users = JSON.parse(contents);

  if (!Array.isArray(users)) {
    throw new TypeError('用户数据格式错误');
  }

  return users;
}

async function setUsers(users) {
  await fs.writeFile(userPath, JSON.stringify(users), 'utf8');
}

async function getUserInfo(username) {
  try {
    const users = await getUsers();
    const normalizedName = String(username ?? '').trim();
    const userInfo = users.find(user => String(user.user_name ?? '').trim() === normalizedName);

    if (!userInfo) {
      return getUserStatus('USER_NOF');
    }

    return getUserStatus('USER_FOND', { data: userInfo });
  } catch (error) {
    console.error('获取用户信息失败:', error);
    return getUserStatus('USER_FERR');
  }
}

module.exports = {
  async addUser(username, pwd) {
    const normalizedName = String(username ?? '').trim();
    const normalizedPassword = String(pwd ?? '').trim();
    if (!normalizedName || !normalizedPassword) {
      return getUserStatus('USER_TRIM');
    }

    const existingUser = await getUserInfo(normalizedName);
    if (existingUser.tag === 'USER_FOND') {
      return getUserStatus('USER_DR');
    }
    if (existingUser.tag !== 'USER_NOF') {
      return existingUser;
    }

    try {
      const users = await getUsers();
      const userId = String(users.length).padStart(5, '0');
      users.push({
        user_id: userId,
        user_name: normalizedName,
        user_pwd: normalizedPassword
      });
      await setUsers(users);
      return getUserStatus('USER_ADD');
    } catch (error) {
      console.error('保存用户信息失败:', error);
      return getUserStatus('USER_FERR');
    }
  },

  async getUserInfo(username) {
    return getUserInfo(username);
  },

  async verifyUser(username, pwd) {
    const userResult = await getUserInfo(username);
    if (userResult.tag !== 'USER_FOND') {
      return userResult;
    }

    const { user_id, user_name, user_pwd } = userResult.data;
    if (decrypt(String(user_pwd).trim()) !== decrypt(String(pwd ?? '').trim())) {
      return getUserStatus('USER_WRPD');
    }

    return getUserStatus('USER_INN', {
      data: { user_id, user_name }
    });
  },

  async verifyToken({ username, userid }) {
    try {
      const users = await getUsers();
      const userInfo = users.find(user => String(user.user_id ?? '').trim() === String(userid ?? '').trim());

      if (!userInfo || userInfo.user_name !== username) {
        return getUserStatus('USER_NOF');
      }

      return getUserStatus('USER_FOND');
    } catch (error) {
      console.error('验证 token 用户失败:', error);
      return getUserStatus('USER_FERR');
    }
  }
};
