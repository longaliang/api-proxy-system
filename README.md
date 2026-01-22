# API 代理管理系统

一个智谱 AI API 代理服务，用一个主 API Key 创建多个虚拟 Key，独立管理每个 Key 的使用限额。

---

## 功能特点

- ✅ 一个主 API Key 创建多个虚拟 Key
- ✅ 每个虚拟 Key 独立的限额管理
- ✅ 实时查看使用量和剩余额度
- ✅ 支持创建、删除、编辑虚拟 Key
- ✅ 完整的管理后台
- ✅ 客户端调用页面

---

## 项目结构

```
api-proxy-system/
├── api/
│   ├── proxy.js              # API 代理接口
│   ├── admin-keys.js         # 获取虚拟 Key 列表
│   ├── admin-create.js       # 创建虚拟 Key
│   └── admin-update-key.js   # 更新/删除虚拟 Key
├── data/
│   └── keys.json             # 初始数据模板
├── admin.html                # 管理后台页面
├── index.html                # 客户端调用页面
├── vercel.json               # Vercel 部署配置
└── package.json              # 项目配置
```

---

## 快速开始

### 1. 准备工作

1. 注册智谱 AI 账号：https://open.bigmodel.cn
2. 创建 API Key

### 2. 部署到 Vercel

#### 方式 A：通过 Git

```bash
cd "e:/english study/api-proxy-system"
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/你的用户名/api-proxy-system.git
git push -u origin main
```

然后访问 https://vercel.com/new 导入仓库。

#### 方式 B：直接拖放

将项目文件夹拖放到 Vercel 部署页面。

### 3. 配置环境变量

在 Vercel 项目设置中添加以下环境变量：

| 变量名 | 值 | 说明 |
|--------|-----|------|
| `MASTER_API_KEY` | 你的智谱 API Key | 主 API Key |
| `ADMIN_KEY` | admin123（可自定义） | 管理员密码 |
| `KV_URL` | Vercel KV URL | KV 数据库地址 |
| `KV_REST_API_TOKEN` | Vercel KV Token | KV 访问令牌 |

### 4. 创建 Vercel KV 数据库

1. 在 Vercel 项目中进入 "Storage" 标签
2. 创建 KV 数据库（免费版即可）
3. 复制 `KV_URL` 和 `KV_REST_API_TOKEN` 到环境变量

---

## 使用方法

### 管理员

访问管理后台：
```
https://你的域名.vercel.app/admin.html
```

输入管理员密码（默认 `admin123`）登录。

### 创建虚拟 Key

1. 登录管理后台
2. 在左侧表单填写：
   - 客户名称
   - 邮箱（可选）
   - Token 限额
3. 点击"创建 Key"
4. 复制生成的虚拟 Key

### 分发给客户

将虚拟 Key 发送给客户，客户有两种使用方式：

#### 方式 1：使用网页
```
https://你的域名.vercel.app/?key=sk-xxxxxxxx
```

#### 方式 2：直接调用 API
```javascript
fetch('https://你的域名.vercel.app/api/proxy', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer sk-xxxxxxxx',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    model: 'glm-4-flash',
    messages: [
      { role: 'user', content: '你好' }
    ]
  })
})
```

---

## API 接口

### 1. 代理接口

**请求：**
```http
POST /api/proxy
Authorization: Bearer {虚拟Key}
Content-Type: application/json

{
  "model": "glm-4-flash",
  "messages": [...]
}
```

**响应：**
```json
{
  "choices": [...],
  "usage": {...},
  "_proxy": {
    "keyName": "客户名称",
    "tokensUsed": 100,
    "totalUsed": 500,
    "limit": 10000,
    "remaining": 9500
  }
}
```

### 2. 管理员接口

| 接口 | 方法 | 功能 |
|------|------|------|
| `/api/admin-keys` | GET | 获取所有虚拟 Key |
| `/api/admin-create` | POST | 创建新虚拟 Key |
| `/api/admin-update-key` | POST | 更新/删除虚拟 Key |

---

## 成本说明

| 项目 | 费用 |
|------|------|
| Vercel 托管 | 免费版够用 |
| Vercel KV | 免费版 256MB |
| 智谱 AI API | 按实际使用计费 |

---

## 安全建议

1. **修改管理员密码**：设置强密码作为 `ADMIN_KEY`
2. **保护主 API Key**：使用环境变量，不要提交到代码仓库
3. **定期检查使用量**：监控异常使用情况
4. **设置合理限额**：根据客户需求设置

---

## 许可证

MIT License
