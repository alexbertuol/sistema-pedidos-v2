import { type Order, type OrderItem, type InsertOrder, type InsertOrderItem, type UpdateOrder, type OrderWithItems, type OrderStats } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Orders
  getOrders(): Promise<OrderWithItems[]>;
  getOrder(id: string): Promise<OrderWithItems | undefined>;
  createOrder(order: InsertOrder, items: InsertOrderItem[]): Promise<OrderWithItems>;
  updateOrder(id: string, updates: UpdateOrder): Promise<OrderWithItems | undefined>;
  deleteOrder(id: string): Promise<boolean>;
  
  // Statistics
  getOrderStats(): Promise<OrderStats>;
  getMonthlyStats(year: number, month: number): Promise<OrderStats>;
  
  // Backup
  exportData(): Promise<{ orders: OrderWithItems[] }>;
  importData(data: { orders: OrderWithItems[] }): Promise<void>;
}

export class MemStorage implements IStorage {
  private orders: Map<string, Order>;
  private orderItems: Map<string, OrderItem>;

  constructor() {
    this.orders = new Map();
    this.orderItems = new Map();
  }

  async getOrders(): Promise<OrderWithItems[]> {
    const ordersArray = Array.from(this.orders.values());
    return ordersArray.map(order => ({
      ...order,
      items: Array.from(this.orderItems.values()).filter(item => item.orderId === order.id)
    }));
  }

  async getOrder(id: string): Promise<OrderWithItems | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;
    
    return {
      ...order,
      items: Array.from(this.orderItems.values()).filter(item => item.orderId === order.id)
    };
  }

  async createOrder(insertOrder: InsertOrder, items: InsertOrderItem[]): Promise<OrderWithItems> {
    const orderId = randomUUID();
    const now = new Date();
    
    const order: Order = {
      ...insertOrder,
      id: orderId,
      paidValue: insertOrder.paidValue || "0",
      createdAt: now,
      updatedAt: now,
    };
    
    this.orders.set(orderId, order);
    
    const createdItems: OrderItem[] = [];
    for (const item of items) {
      const itemId = randomUUID();
      const orderItem: OrderItem = {
        ...item,
        id: itemId,
        orderId,
      };
      this.orderItems.set(itemId, orderItem);
      createdItems.push(orderItem);
    }
    
    return {
      ...order,
      items: createdItems,
    };
  }

  async updateOrder(id: string, updates: UpdateOrder): Promise<OrderWithItems | undefined> {
    const existing = this.orders.get(id);
    if (!existing) return undefined;
    
    const updated: Order = {
      ...existing,
      ...updates,
      updatedAt: new Date(),
    };
    
    this.orders.set(id, updated);
    
    return {
      ...updated,
      items: Array.from(this.orderItems.values()).filter(item => item.orderId === id)
    };
  }

  async deleteOrder(id: string): Promise<boolean> {
    const deleted = this.orders.delete(id);
    
    // Delete associated items
    Array.from(this.orderItems.entries()).forEach(([itemId, item]) => {
      if (item.orderId === id) {
        this.orderItems.delete(itemId);
      }
    });
    
    return deleted;
  }

  async getOrderStats(): Promise<OrderStats> {
    return this.calculateStats(Array.from(this.orders.values()));
  }

  async getMonthlyStats(year: number, month: number): Promise<OrderStats> {
    const monthlyOrders = Array.from(this.orders.values()).filter(order => {
      if (!order.createdAt) return false;
      const orderDate = new Date(order.createdAt);
      return orderDate.getFullYear() === year && orderDate.getMonth() === month - 1;
    });
    
    return this.calculateStats(monthlyOrders);
  }

  private calculateStats(orders: Order[]): OrderStats {
    const stats: OrderStats = {
      inProduction: 0,
      ready: 0,
      delivered: 0,
      totalRevenue: 0,
      categoryStats: {
        papelaria: 0,
        mdf: 0,
        sublimacao: 0,
      },
      originStats: {
        whatsapp: 0,
        messenger: 0,
        instagram: 0,
      },
    };

    for (const order of orders) {
      // Status counts
      if (order.inProduction) stats.inProduction++;
      if (order.ready) stats.ready++;
      if (order.delivered) stats.delivered++;
      
      // Revenue (using total value of orders, not just paid amount)
      stats.totalRevenue += parseFloat(order.totalValue || "0");
      
      // Origin stats
      if (order.origin === "whatsapp") stats.originStats.whatsapp++;
      else if (order.origin === "messenger") stats.originStats.messenger++;
      else if (order.origin === "instagram") stats.originStats.instagram++;
      
      // Category stats
      const orderItems = Array.from(this.orderItems.values()).filter(item => item.orderId === order.id);
      for (const item of orderItems) {
        const itemTotal = parseFloat(item.totalValue);
        if (item.category === "papelaria") stats.categoryStats.papelaria += itemTotal;
        else if (item.category === "mdf") stats.categoryStats.mdf += itemTotal;
        else if (item.category === "sublimacao") stats.categoryStats.sublimacao += itemTotal;
      }
    }

    return stats;
  }

  async exportData(): Promise<{ orders: OrderWithItems[] }> {
    return {
      orders: await this.getOrders(),
    };
  }

  async importData(data: { orders: OrderWithItems[] }): Promise<void> {
    this.orders.clear();
    this.orderItems.clear();
    
    for (const orderWithItems of data.orders) {
      const { items, ...order } = orderWithItems;
      this.orders.set(order.id, order);
      
      for (const item of items) {
        this.orderItems.set(item.id, item);
      }
    }
  }
}

export const storage = new MemStorage();
