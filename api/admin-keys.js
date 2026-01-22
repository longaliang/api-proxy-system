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
    // 使用 Upstash Redis REST API
    const url = process.env.upstash_KV_REST_API_URL;
    const token = process.env.upstash_KV_REST_API_TOKEN;

    if (!url || !token) {
      return res.status(500).json({
        error: '数据库未配置',
        message: '请先在 Vercel 项目中创建 Upstash Redis 数据库',
        configured: false
      });
    }

    // 获取所有以 subkey_ 开头的键
    const keysResponse = await fetch(`${url}/keys/subkey_*`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!keysResponse.ok) {
      return res.status(500).json({ error: '获取 Key 列表失败' });
    }

    const keysResult = await keysResponse.json();
    const keyNames = keysResult.result || [];

    // 获取每个 Key 的详细信息
    const keys = [];
    for (const keyName of keyNames) {
      const keyResponse = await fetch(`${url}/get/${keyName}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (keyResponse.ok) {
        const keyResult = await keyResponse.json();
        if (keyResult.result) {
          const info = JSON.parse(keyResult.result);
          const subKey = keyName.replace('subkey_', '');
          keys.push({
            key: subKey,
            ...info,
            remaining: info.limit - info.used,
            percentage: info.limit > 0 ? ((info.used / info.limit) * 100).toFixed(1) + '%' : '0%'
          });
        }
      }
    }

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
