// API 代理 - 接收虚拟 Key 请求，用主 Key 转发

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

  try {
    // 从 Authorization header 获取虚拟 Key
    const authHeader = req.headers.authorization || '';
    const subKey = authHeader.replace('Bearer ', '').trim();

    if (!subKey) {
      return res.status(401).json({ error: '缺少 API Key' });
    }

    // 使用 Upstash Redis
    const { Redis } = require('@upstash/redis');
    const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_URL || process.env.REDIS_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || process.env.REDIS_TOKEN;

    if (!url || !token) {
      return res.status(500).json({
        error: '服务器配置错误：数据库未配置',
        hint: '请在 Vercel 项目中创建 Upstash Redis 数据库'
      });
    }

    const redis = new Redis({ url, token });
    const keyData = await redis.get(`subkey_${subKey}`);

    if (!keyData) {
      return res.status(401).json({ error: '无效的 API Key' });
    }

    // 解析 Key 数据
    const keyInfo = JSON.parse(keyData);

    // 检查是否超限
    if (keyInfo.used >= keyInfo.limit) {
      return res.status(403).json({
        error: 'API Key 额度已用完',
        used: keyInfo.used,
        limit: keyInfo.limit
      });
    }

    // 获取主 API Key
    const masterKey = process.env.MASTER_API_KEY;
    if (!masterKey) {
      return res.status(500).json({
        error: '服务器配置错误：缺少主 API Key',
        hint: '请在 Vercel 环境变量中设置 MASTER_API_KEY'
      });
    }

    // 获取请求体
    const requestBody = req.body;

    // 调用智谱 AI API
    const response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${masterKey}`
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const error = await response.json();
      return res.status(500).json({
        error: '智谱 API 错误',
        details: error
      });
    }

    const result = await response.json();

    // 计算 token 消耗
    const tokensUsed = result.usage?.total_tokens || 0;
    const newUsed = keyInfo.used + tokensUsed;

    // 更新 Redis 中的使用量
    keyInfo.used = newUsed;
    keyInfo.lastUsed = new Date().toISOString();
    await redis.set(`subkey_${subKey}`, JSON.stringify(keyInfo));

    // 返回结果
    return res.status(200).json({
      ...result,
      _proxy: {
        keyName: keyInfo.name,
        tokensUsed: tokensUsed,
        totalUsed: newUsed,
        limit: keyInfo.limit,
        remaining: keyInfo.limit - newUsed
      }
    });

  } catch (error) {
    console.error('Proxy error:', error);
    return res.status(500).json({ error: '代理服务器错误: ' + error.message });
  }
}
