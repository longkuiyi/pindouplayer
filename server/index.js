require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 模拟数据库：存储订单状态
const orders = {};

/**
 * 支付配置 (当你拿到个体户资质后填入这里)
 */
const PAYMENT_CONFIG = {
  WECHAT: {
    mchid: process.env.WX_MCHID || 'MOCK_MCHID',
    serial_no: process.env.WX_SERIAL_NO || 'MOCK_SERIAL',
    private_key: process.env.WX_PRIVATE_KEY || 'MOCK_KEY',
    api_v3_key: process.env.WX_V3_KEY || 'MOCK_V3_KEY',
  },
  ALIPAY: {
    app_id: process.env.ALI_APPID || 'MOCK_APPID',
    private_key: process.env.ALI_PRIVATE_KEY || 'MOCK_KEY',
    alipay_public_key: process.env.ALI_PUBLIC_KEY || 'MOCK_PUB_KEY',
  }
};

/**
 * 1. 创建订单接口 (Official Pattern)
 */
app.post('/api/payment/create', async (req, res) => {
  const { amount, description, method } = req.body;
  const orderId = `ORDER_${Date.now()}`;
  
  console.log(`[Backend] Creating ${method} order: ${orderId} for ${amount} cents`);

  // 记录初始订单
  orders[orderId] = {
    amount,
    description,
    method,
    status: 'PENDING',
    createdAt: new Date()
  };

  try {
    if (method === 'WECHAT') {
      // TODO: 调用微信支付 Native 下单 API (V3)
      // 这里生成一个模拟的扫码链接
      const mockCodeUrl = `weixin://wxpay/bizpayurl?pr=OFFICIAL_MOCK_${orderId}`;
      res.json({
        success: true,
        orderId,
        payUrl: mockCodeUrl
      });
    } else {
      // TODO: 调用支付宝当面付 (alipay.trade.precreate)
      const mockAliPayUrl = `https://qr.alipay.com/OFFICIAL_MOCK_${orderId}`;
      res.json({
        success: true,
        orderId,
        payUrl: mockAliPayUrl
      });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * 2. 支付成功异步回调通知 (Webhook)
 * 这是支付平台服务器调用的接口
 */
app.post('/api/payment/webhook/:method', (req, res) => {
  const { method } = req.params;
  console.log(`[Backend] Received ${method} payment notification`);

  // TODO: 验签逻辑 (验证是否真的是微信/支付宝发来的)
  // ...
  
  // 模拟从报文中提取订单号
  const { out_trade_no } = req.body; // 假设字段名
  
  if (orders[out_trade_no]) {
    orders[out_trade_no].status = 'PAID';
    orders[out_trade_no].paidAt = new Date();
    console.log(`[Backend] Order ${out_trade_no} marked as PAID via Webhook`);
  }

  // 返回给支付平台成功标志
  res.send(method === 'WECHAT' ? { code: 'SUCCESS', message: 'OK' } : 'success');
});

/**
 * 3. 前端查询状态接口
 */
app.get('/api/payment/status', (req, res) => {
  const { orderId } = req.query;
  const order = orders[orderId];
  
  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  res.json({
    orderId,
    status: order.status
  });
});

app.listen(PORT, () => {
  console.log(`Payment Backend Server running at http://localhost:${PORT}`);
});
