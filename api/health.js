// 健康检查端点 - 不依赖 Redis
export default async function handler(req, res) {
  // 设置 CORS 头
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  // 处理 OPTIONS 预检请求
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 只允许 GET 请求
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // 检查环境变量
    const checks = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      checks: {
        masterKey: !!process.env.MASTER_API_KEY,
        redisUrl: !!process.env.upstash_KV_REST_API_URL,
        redisToken: !!process.env.upstash_KV_REST_API_TOKEN,
        adminKey: !!process.env.ADMIN_KEY
      }
    };

    // 判断整体状态
    const allConfigured = Object.values(checks.checks).every(v => v === true);
    checks.healthy = allConfigured;

    return res.status(200).json(checks);

  } catch (error) {
    console.error('Health check error:', error);
    return res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
}
