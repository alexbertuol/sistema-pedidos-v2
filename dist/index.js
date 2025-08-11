// server/index.ts
import express2 from "express";

// server/routes.ts
import { createServer } from "http";

// server/storage.ts
import { randomUUID } from "crypto";
var MemStorage = class {
  orders;
  orderItems;
  constructor() {
    this.orders = /* @__PURE__ */ new Map();
    this.orderItems = /* @__PURE__ */ new Map();
  }
  async getOrders() {
    const ordersArray = Array.from(this.orders.values());
    return ordersArray.map((order) => ({
      ...order,
      items: Array.from(this.orderItems.values()).filter((item) => item.orderId === order.id)
    }));
  }
  async getOrder(id) {
    const order = this.orders.get(id);
    if (!order) return void 0;
    return {
      ...order,
      items: Array.from(this.orderItems.values()).filter((item) => item.orderId === order.id)
    };
  }
  async createOrder(insertOrder, items) {
    const orderId = randomUUID();
    const now = /* @__PURE__ */ new Date();
    const order = {
      ...insertOrder,
      id: orderId,
      paidValue: insertOrder.paidValue || "0",
      createdAt: now,
      updatedAt: now
    };
    this.orders.set(orderId, order);
    const createdItems = [];
    for (const item of items) {
      const itemId = randomUUID();
      const orderItem = {
        ...item,
        id: itemId,
        orderId
      };
      this.orderItems.set(itemId, orderItem);
      createdItems.push(orderItem);
    }
    return {
      ...order,
      items: createdItems
    };
  }
  async updateOrder(id, updates) {
    const existing = this.orders.get(id);
    if (!existing) return void 0;
    const updated = {
      ...existing,
      ...updates,
      updatedAt: /* @__PURE__ */ new Date()
    };
    this.orders.set(id, updated);
    return {
      ...updated,
      items: Array.from(this.orderItems.values()).filter((item) => item.orderId === id)
    };
  }
  async deleteOrder(id) {
    const deleted = this.orders.delete(id);
    Array.from(this.orderItems.entries()).forEach(([itemId, item]) => {
      if (item.orderId === id) {
        this.orderItems.delete(itemId);
      }
    });
    return deleted;
  }
  async getOrderStats() {
    return this.calculateStats(Array.from(this.orders.values()));
  }
  async getMonthlyStats(year, month) {
    const monthlyOrders = Array.from(this.orders.values()).filter((order) => {
      if (!order.createdAt) return false;
      const orderDate = new Date(order.createdAt);
      return orderDate.getFullYear() === year && orderDate.getMonth() === month - 1;
    });
    return this.calculateStats(monthlyOrders);
  }
  calculateStats(orders2) {
    const stats = {
      inProduction: 0,
      ready: 0,
      delivered: 0,
      totalRevenue: 0,
      categoryStats: {
        papelaria: 0,
        mdf: 0,
        sublimacao: 0
      },
      originStats: {
        whatsapp: 0,
        messenger: 0,
        instagram: 0
      }
    };
    for (const order of orders2) {
      if (order.inProduction) stats.inProduction++;
      if (order.ready) stats.ready++;
      if (order.delivered) stats.delivered++;
      stats.totalRevenue += parseFloat(order.totalValue || "0");
      if (order.origin === "whatsapp") stats.originStats.whatsapp++;
      else if (order.origin === "messenger") stats.originStats.messenger++;
      else if (order.origin === "instagram") stats.originStats.instagram++;
      const orderItems2 = Array.from(this.orderItems.values()).filter((item) => item.orderId === order.id);
      for (const item of orderItems2) {
        const itemTotal = parseFloat(item.totalValue);
        if (item.category === "papelaria") stats.categoryStats.papelaria += itemTotal;
        else if (item.category === "mdf") stats.categoryStats.mdf += itemTotal;
        else if (item.category === "sublimacao") stats.categoryStats.sublimacao += itemTotal;
      }
    }
    return stats;
  }
  async exportData() {
    return {
      orders: await this.getOrders()
    };
  }
  async importData(data) {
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
};
var storage = new MemStorage();

// shared/schema.ts
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
var orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone").notNull(),
  origin: text("origin").notNull(),
  // whatsapp, messenger, instagram
  totalValue: decimal("total_value", { precision: 10, scale: 2 }).notNull(),
  paidValue: decimal("paid_value", { precision: 10, scale: 2 }).default("0"),
  remainingValue: decimal("remaining_value", { precision: 10, scale: 2 }).notNull(),
  // Status flags
  inProduction: boolean("in_production").default(false),
  ready: boolean("ready").default(false),
  delivered: boolean("delivered").default(false),
  paid: boolean("paid").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});
var orderItems = pgTable("order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  productName: text("product_name").notNull(),
  category: text("category").notNull(),
  // papelaria, mdf, sublimacao
  quantity: integer("quantity").notNull(),
  unitValue: decimal("unit_value", { precision: 10, scale: 2 }).notNull(),
  totalValue: decimal("total_value", { precision: 10, scale: 2 }).notNull()
});
var insertOrderSchema = createInsertSchema(orders).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});
var insertOrderItemSchema = createInsertSchema(orderItems).omit({
  id: true
});
var updateOrderSchema = insertOrderSchema.partial();

// server/routes.ts
import { z } from "zod";
var createOrderWithItemsSchema = z.object({
  order: insertOrderSchema,
  items: z.array(insertOrderItemSchema.omit({ orderId: true }))
});
async function registerRoutes(app2) {
  app2.get("/api/orders", async (req, res) => {
    try {
      const orders2 = await storage.getOrders();
      res.json(orders2);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });
  app2.get("/api/orders/:id", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });
  app2.post("/api/orders", async (req, res) => {
    try {
      const { order, items } = createOrderWithItemsSchema.parse(req.body);
      const itemsWithOrderId = items.map((item) => ({ ...item, orderId: "" }));
      const createdOrder = await storage.createOrder(order, itemsWithOrderId);
      res.status(201).json(createdOrder);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid order data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create order" });
    }
  });
  app2.put("/api/orders/:id", async (req, res) => {
    try {
      const updates = updateOrderSchema.parse(req.body);
      const updatedOrder = await storage.updateOrder(req.params.id, updates);
      if (!updatedOrder) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(updatedOrder);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid update data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update order" });
    }
  });
  app2.delete("/api/orders/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteOrder(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete order" });
    }
  });
  app2.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getOrderStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch statistics" });
    }
  });
  app2.get("/api/stats/:year/:month", async (req, res) => {
    try {
      const year = parseInt(req.params.year);
      const month = parseInt(req.params.month);
      if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
        return res.status(400).json({ message: "Invalid year or month" });
      }
      const stats = await storage.getMonthlyStats(year, month);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch monthly statistics" });
    }
  });
  app2.get("/api/backup/export", async (req, res) => {
    try {
      const data = await storage.exportData();
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: "Failed to export data" });
    }
  });
  app2.post("/api/backup/import", async (req, res) => {
    try {
      await storage.importData(req.body);
      res.json({ message: "Data imported successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to import data" });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express2();
app.use(express2.json());
app.use(express2.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const start = Date.now();
  const path3 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path3.startsWith("/api")) {
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
})();
