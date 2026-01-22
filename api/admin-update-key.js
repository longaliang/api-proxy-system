// 管理员 API - 更新/删除虚拟 Key

export default async function handler(req, res) {
  // 设置 CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, DELETE, OPTIONS');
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

  const { key, action, limit } = req.body;

  if (!key) {
    return res.status(400).json({ error: '缺少虚拟 Key' });
  }

  try {
    const redisUrl = process.env.REDIS_URL;
    const { createClient } = await import('redis');
    const redis = createClient({ url: redisUrl });
    await redis.connect();

    // 获取当前 Key 数据
    const keyData = await redis.get(`subkey_${key}`);

    if (!keyData) {
      await redis.quit();
      return res.status(404).json({ error: '虚拟 Key 不存在' });
    }

    const keyInfo = JSON.parse(keyData);

    // 删除 Key
    if (action === 'delete') {
      await redis.del(`subkey_${key}`);
      await redis.quit();
      return res.status(200).json({
        success: true,
        message: '虚拟 Key 已删除'
      });
    }

    // 更新限额
    if (action === 'update_limit' && limit !== undefined) {
      keyInfo.limit = parseInt(limit);
      await redis.set(`subkey_${key}`, JSON.stringify(keyInfo));
      await redis.quit();
      return res.status(200).json({
        success: true,
        message: '限额已更新',
        info: keyInfo
      });
    }

    // 重置使用量
    if (action === 'reset_usage') {
      keyInfo.used = 0;
      await redis.set(`subkey_${key}`, JSON.stringify(keyInfo));
      await redis.quit();
      return res.status(200).json({
        success: true,
        message: '使用量已重置',
        info: keyInfo
      });
    }

    await redis.quit();
    return res.status(400).json({ error: '无效的操作' });

  } catch (error) {
    console.error('Error:', error);
    return res.status(500).json({ error: '服务器错误: ' + error.message });
  }
}
