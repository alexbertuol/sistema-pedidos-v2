import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { OrderWithItems, InsertOrder, InsertOrderItem, UpdateOrder } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { indexedDB } from "@/lib/indexeddb";

export function useOrders() {
  return useQuery({
    queryKey: ["/api/orders"],
    queryFn: async (): Promise<OrderWithItems[]> => {
      try {
        // Try to fetch from server first
        const response = await fetch("/api/orders");
        if (response.ok) {
          const orders = await response.json();
          // Sync with IndexedDB
          await indexedDB.syncWithServer(orders);
          return orders;
        }
      } catch (error) {
        console.log("Server not available, using offline data");
      }
      
      // Fallback to IndexedDB
      await indexedDB.init();
      return await indexedDB.getOrders();
    },
    refetchInterval: 30000, // Refresh every 30 seconds
    refetchIntervalInBackground: false,
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ["/api/orders", id],
    queryFn: async (): Promise<OrderWithItems | null> => {
      try {
        const response = await fetch(`/api/orders/${id}`);
        if (response.ok) {
          return await response.json();
        }
      } catch (error) {
        console.log("Server not available, using offline data");
      }
      
      await indexedDB.init();
      return (await indexedDB.getOrder(id)) || null;
    },
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (data: { order: InsertOrder; items: Omit<InsertOrderItem, "orderId">[] }) => {
      try {
        // Try server first
        const response = await apiRequest("POST", "/api/orders", data);
        return await response.json();
      } catch (error) {
        // Fallback to IndexedDB
        console.log("Server not available, saving offline");
        await indexedDB.init();
        
        const orderId = crypto.randomUUID();
        const now = new Date();
        
        const order: OrderWithItems = {
          ...data.order,
          id: orderId,
          paidValue: data.order.paidValue || "0",
          createdAt: now,
          updatedAt: now,
          items: data.items.map(item => ({
            ...item,
            id: crypto.randomUUID(),
            orderId,
          })),
        };
        
        await indexedDB.saveOrder(order);
        return order;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
  });
}

export function useUpdateOrder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: UpdateOrder }) => {
      try {
        const response = await apiRequest("PUT", `/api/orders/${id}`, updates);
        return await response.json();
      } catch (error) {
        console.log("Server not available, updating offline");
        await indexedDB.init();
        
        const existingOrder = await indexedDB.getOrder(id);
        if (!existingOrder) throw new Error("Order not found");
        
        const updatedOrder: OrderWithItems = {
          ...existingOrder,
          ...updates,
          updatedAt: new Date(),
        };
        
        await indexedDB.saveOrder(updatedOrder);
        return updatedOrder;
      }
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
  });
}

export function useDeleteOrder() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      try {
        await apiRequest("DELETE", `/api/orders/${id}`);
      } catch (error) {
        console.log("Server not available, deleting offline");
        await indexedDB.init();
        await indexedDB.deleteOrder(id);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
    },
  });
}
