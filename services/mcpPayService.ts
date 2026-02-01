/**
 * 微信支付 MCP (Model Context Protocol) 服务
 * 模拟 MCP 协议中的支付工具调用逻辑
 */

export interface MCPToolResponse {
  tool: string;
  success: boolean;
  data: any;
  error?: string;
}

export interface PaymentInfo {
  orderNo: string;
  amount: number; // 分
  description: string;
  status: 'PENDING' | 'SUCCESS' | 'EXPIRED';
  codeUrl?: string;
}

class MCPPayService {
  // 模拟内存中的订单存储
  private orders: Map<string, PaymentInfo> = new Map();

  /**
   * MCP Tool: native_pay
   * 作用：生成支付二维码链接
   */
  async native_pay(amount: number, description: string): Promise<MCPToolResponse> {
    console.log(`[MCP] Calling native_pay tool: ${amount} cents, ${description}`);
    
    // 模拟后端/MCP Server 处理逻辑
    const orderNo = `MCP_WX_${Date.now()}`;
    
    // 这里是微信支付正式版会返回的 URL 格式
    // 在正式环境下，这应该是由后端调用微信 API 返回的真实 code_url
    const mockCodeUrl = `weixin://wxpay/bizpayurl?pr=MOCK_${Math.random().toString(36).substring(7)}`;

    const newOrder: PaymentInfo = {
      orderNo,
      amount,
      description,
      status: 'PENDING',
      codeUrl: mockCodeUrl
    };

    this.orders.set(orderNo, newOrder);

    return {
      tool: 'native_pay',
      success: true,
      data: {
        order_no: orderNo,
        code_url: mockCodeUrl,
        expires_in: 3600
      }
    };
  }

  /**
   * MCP Tool: query_order
   * 作用：查询订单支付状态
   */
  async query_order(orderNo: string): Promise<MCPToolResponse> {
    console.log(`[MCP] Calling query_order tool for: ${orderNo}`);
    
    const order = this.orders.get(orderNo);
    if (!order) {
      return {
        tool: 'query_order',
        success: false,
        data: null,
        error: '订单不存在'
      };
    }

    // 模拟支付逻辑：如果是模拟环境，我们随机模拟支付成功
    // 在真实 MCP 环境下，这里会去微信服务器查
    return {
      tool: 'query_order',
      success: true,
      data: {
        order_no: orderNo,
        trade_state: order.status,
        trade_state_desc: order.status === 'SUCCESS' ? '支付成功' : '未支付'
      }
    };
  }

  /**
   * 模拟：手动设置订单成功（用于演示环境测试）
   */
  mock_set_success(orderNo: string) {
    const order = this.orders.get(orderNo);
    if (order) {
      order.status = 'SUCCESS';
      this.orders.set(orderNo, order);
    }
  }
}

export const mcpPayService = new MCPPayService();
