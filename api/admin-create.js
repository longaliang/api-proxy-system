// 管理员 API - 创建新的虚拟 Key

export default async function handler(req, res) {
  // 设置 CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // 处理 OPTIONS 预检请求
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 只允许 POST 请求
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // 验证管理员权限
  const authHeader = req.headers.authorization || '';
  const expectedKey = `Bearer ${process.env.ADMIN_KEY || 'admin123'}`;

  if (authHeader !== expectedKey) {
    return res.status(401).json({ error: '未授权访问' });
  }

  const { name, limit, email } = req.body;

  if (!name) {
    return res.status(400).json({ error: '请输入客户名称' });
  }

  if (!limit || limit <= 0) {
    return res.status(400).json({ error: '请输入有效的限额' });
  }

  try {
    // 生成随机虚拟 Key
    const { randomBytes } = require('crypto');
    const subKey = 'sk-' + randomBytes(16).toString('hex');

    const keyInfo = {
      name: name,
      email: email || '',
      limit: parseInt(limit),
      used: 0,
      createdAt: new Date().toISOString(),
      lastUsed: null
    };

    // 使用 Upstash Redis
    const { Redis } = require('@upstash/redis');
    const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_URL || process.env.REDIS_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || process.env.REDIS_TOKEN;

    const redis = new Redis({ url, token });
    await redis.set(`subkey_${subKey}`, JSON.stringify(keyInfo));

    return res.status(200).json({
      success: true,
      key: subKey,
      info: keyInfo,
      message: '虚拟 Key 创建成功'
    });

  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: '服务器错误: ' + error.message });
  }
}
