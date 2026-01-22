// 管理员 API - 获取所有虚拟 Key 列表

export default async function handler(req, res) {
  // 设置 CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // 处理 OPTIONS 预检请求
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 验证管理员权限
  const authHeader = req.headers.authorization || '';
  const expectedKey = `Bearer ${process.env.ADMIN_KEY || 'admin123'}`;

  if (authHeader !== expectedKey) {
    return res.status(401).json({ error: '未授权访问' });
  }

  try {
    // 使用 Upstash Redis
    const { Redis } = require('@upstash/redis');

    // 检查环境变量，支持多种配置方式
    const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_URL || process.env.REDIS_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || process.env.REDIS_TOKEN;

    if (!url || !token) {
      return res.status(500).json({
        error: '数据库未配置',
        message: '请先在 Vercel 项目中创建 Upstash Redis 数据库',
        configured: false,
        envFound: {
          UPSTASH_REDIS_REST_URL: !!url,
          UPSTASH_REDIS_REST_TOKEN: !!token
        }
      });
    }

    const redis = new Redis({
      url: url,
      token: token
    });

    // 获取所有虚拟 Key
    const keys = [];
    let cursor = 0;

    do {
      const result = await redis.scan(cursor, {
        match: 'subkey_*',
        count: 100
      });

      cursor = result[0];
      const keyNames = result[1];

      for (const keyName of keyNames) {
        const keyData = await redis.get(keyName);
        if (keyData) {
          const info = JSON.parse(keyData);
          const subKey = keyName.replace('subkey_', '');
          keys.push({
            key: subKey,
            ...info,
            remaining: info.limit - info.used,
            percentage: info.limit > 0 ? ((info.used / info.limit) * 100).toFixed(1) + '%' : '0%'
          });
        }
      }
    } while (cursor !== 0);

    return res.status(200).json({
      success: true,
      keys: keys,
      masterKeyConfigured: !!process.env.MASTER_API_KEY,
      redisConfigured: true
    });

  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({
      error: '服务器错误: ' + error.message,
      details: error.stack
    });
  }
}
