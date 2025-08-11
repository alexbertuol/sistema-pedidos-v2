import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, integer, boolean, timestamp, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  origin: text("origin").notNull(), // whatsapp, messenger, instagram
  totalValue: decimal("total_value", { precision: 10, scale: 2 }).notNull(),
  paidValue: decimal("paid_value", { precision: 10, scale: 2 }).default("0"),
  remainingValue: decimal("remaining_value", { precision: 10, scale: 2 }).notNull(),
  
  // Status flags
  inProduction: boolean("in_production").default(false),
  ready: boolean("ready").default(false),
  delivered: boolean("delivered").default(false),
  paid: boolean("paid").default(false),
  
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productName: text("product_name").notNull(),
  category: text("category").notNull(), // papelaria, mdf, sublimacao
  quantity: integer("quantity").notNull(),
  unitValue: decimal("unit_value", { precision: 10, scale: 2 }).notNull(),
  totalValue: decimal("total_value", { precision: 10, scale: 2 }).notNull(),
});

export const insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertOrderItemSchema = createInsertSchema(orderItems).omit({
  id: true,
});

export const updateOrderSchema = insertOrderSchema.partial();

export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type UpdateOrder = z.infer<typeof updateOrderSchema>;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;

export type OrderWithItems = Order & {
  items: OrderItem[];
};

export type OrderStats = {
  inProduction: number;
  ready: number;
  delivered: number;
  totalRevenue: number;
  categoryStats: {
    papelaria: number;
    mdf: number;
    sublimacao: number;
  };
  originStats: {
    whatsapp: number;
    messenger: number;
    instagram: number;
  };
};
