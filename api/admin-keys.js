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
    const { createClient } = require('@vercel/kv');
    const kv = createClient({
      url: process.env.KV_URL,
      token: process.env.KV_REST_API_TOKEN,
    });

    // 获取所有以 subkey_ 开头的键
    const keys = [];
    const scanResult = await kv.scan('subkey_', 100);

    for (const key of scanResult) {
      const keyData = await kv.get(key);
      if (keyData) {
        const info = JSON.parse(keyData);
        // 从键名中提取虚拟 Key
        const subKey = key.replace('subkey_', '');
        keys.push({
          key: subKey,
          ...info,
          remaining: info.limit - info.used,
          percentage: info.limit > 0 ? ((info.used / info.limit) * 100).toFixed(1) + '%' : '0%'
        });
      }
    }

    return res.status(200).json({
      success: true,
      keys: keys,
      masterKeyConfigured: !!process.env.MASTER_API_KEY
    });

  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: '服务器错误: ' + error.message });
  }
}
