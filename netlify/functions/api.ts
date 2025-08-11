import type { Handler } from "@netlify/functions";

// In-memory storage for Netlify functions
let ordersStorage: any[] = [];

const handler: Handler = async (event, context) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Content-Type": "application/json",
  };

  // Handle CORS preflight
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  const path = event.path.replace("/.netlify/functions/api", "");
  const method = event.httpMethod;

  try {
    // Routes
    if (path === "/orders" && method === "GET") {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(ordersStorage),
      };
    }

    if (path === "/orders" && method === "POST") {
      const body = JSON.parse(event.body || "{}");
      const orderId = crypto.randomUUID();
      const now = new Date();

      const order: OrderWithItems = {
        ...body.order,
        id: orderId,
        createdAt: now,
        updatedAt: now,
        items: body.items.map((item: any) => ({
          ...item,
          id: crypto.randomUUID(),
          orderId,
        })),
      };

      ordersStorage.push(order);

      return {
        statusCode: 201,
        headers,
        body: JSON.stringify(order),
      };
    }

    if (path.startsWith("/orders/") && method === "PUT") {
      const orderId = path.split("/")[2];
      const body = JSON.parse(event.body || "{}");
      
      const orderIndex = ordersStorage.findIndex(o => o.id === orderId);
      if (orderIndex === -1) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: "Order not found" }),
        };
      }

      ordersStorage[orderIndex] = {
        ...ordersStorage[orderIndex],
        ...body.order,
        updatedAt: new Date(),
        items: body.items?.map((item: any) => ({
          ...item,
          orderId,
        })) || ordersStorage[orderIndex].items,
      };

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(ordersStorage[orderIndex]),
      };
    }

    if (path.startsWith("/orders/") && method === "DELETE") {
      const orderId = path.split("/")[2];
      const orderIndex = ordersStorage.findIndex(o => o.id === orderId);
      
      if (orderIndex === -1) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: "Order not found" }),
        };
      }

      ordersStorage.splice(orderIndex, 1);

      return {
        statusCode: 204,
        headers,
        body: "",
      };
    }

    if (path === "/stats" && method === "GET") {
      const stats = {
        inProduction: ordersStorage.filter(o => o.inProduction && !o.ready).length,
        ready: ordersStorage.filter(o => o.ready && !o.delivered).length,
        delivered: ordersStorage.filter(o => o.delivered && !o.paid).length,
        totalRevenue: ordersStorage.reduce((sum, order) => {
          const orderTotal = order.items.reduce((total, item) => 
            total + (parseFloat(item.unitValue) * item.quantity), 0
          );
          return sum + orderTotal;
        }, 0),
      };

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify(stats),
      };
    }

    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: "Not found" }),
    };

  } catch (error) {
    console.error("Function error:", error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: "Internal server error" }),
    };
  }
};

export { handler };