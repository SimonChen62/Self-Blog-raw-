export default {
  "info": {
    title: '个人信息',
    formData: [
      { label: '用户名', query: 'username', type: 'text', readonly: true },
      { label: '昵称', query: 'nikname', type: 'text', placeholder: '数字、英文或汉字，1-8位' },
      { label: '邮箱（选填）', query: 'email', type: 'email', placeholder: '请输入邮箱地址' },
      { label: '签名', query: 'signature', type: 'text', placeholder: '请输入你的个性签名' }
    ]
  },
  "login": {
    title: '登录',
    formData: [
      {
        label: "用户名",
        query: "username",
        type: "text",
        placeholder: "用户名: 6-8位 字母数字"
      },
      {
        label: "密码",
        query: "password",
        type: "password",
        placeholder: "密码: 8-12位 最少包含一位(数字/大小写字母)"
      }
    ],
    btns: [
      {
        targetName: 'close',
        name: '取消'
      },
      {
        targetName: 'confirm',
        name: '提交'
      }
    ]
  },
  "register": {
    title: '注册',
    formData: [
      {
        label: "用户名",
        query: "username",
        type: "text",
        placeholder: "用户名: 6-8位 字母数字"
      },
      {
        label: "邮箱（选填）",
        query: "email",
        type: "email",
        placeholder: "请输入邮箱地址"
      },
      {
        label: "密码",
        query: "password",
        type: "password",
        placeholder: "密码: 8-12位 最少包含一位(数字/大小写字母)"
      }
    ],
    btns: [
      {
        targetName: 'close',
        name: '取消'
      },
      {
        targetName: 'confirm',
        name: '提交'
      }
    ]
  }
}
