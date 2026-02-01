/**
 * 真实支付服务 (对接 PayJS / 支付宝当面付)
 * 注意：正式环境下，所有签名和 API Key 必须放在后端处理
 */

export type PaymentMethod = 'WECHAT' | 'ALIPAY';

export interface CreateOrderParams {
  amount: number;      // 金额（分）
  description: string; // 商品描述
  method: PaymentMethod;
}

export interface OrderResponse {
  success: boolean;
  orderId: string;     // 您的系统订单号
  payUrl: string;      // 支付二维码链接
  qrcodeUrl: string;   // 直接可显示的二维码图片地址 (PayJS 包含)
  error?: string;
}

class RealPaymentService {
  // 指向刚才创建的 Node.js 后端地址
  private readonly API_BASE = 'http://localhost:3001/api/payment';

  /**
   * 创建真实订单
   */
  async createOrder(params: CreateOrderParams): Promise<OrderResponse> {
    try {
      const response = await fetch(`${this.API_BASE}/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });

      if (!response.ok) throw new Error('后端下单失败');
      
      const data = await response.json();
      return {
        success: data.success,
        orderId: data.orderId,
        payUrl: data.payUrl,
        qrcodeUrl: '',
      };
    } catch (error) {
      console.error('下单异常:', error);
      return {
        success: false,
        orderId: '',
        payUrl: '',
        qrcodeUrl: '',
        error: error.message
      };
    }
  }

  /**
   * 检查支付状态
   */
  async checkStatus(orderId: string): Promise<{ paid: boolean }> {
    try {
      const response = await fetch(`${this.API_BASE}/status?orderId=${orderId}`);
      const data = await response.json();
      return { paid: data.status === 'PAID' };
    } catch (error) {
      return { paid: false };
    }
  }
}

export const realPaymentService = new RealPaymentService();
