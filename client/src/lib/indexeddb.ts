import { OrderWithItems } from "@shared/schema";

const DB_NAME = "OrdersDB";
const DB_VERSION = 1;
const ORDERS_STORE = "orders";

class IndexedDBManager {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        if (!db.objectStoreNames.contains(ORDERS_STORE)) {
          const store = db.createObjectStore(ORDERS_STORE, { keyPath: "id" });
          store.createIndex("customerName", "customerName", { unique: false });
          store.createIndex("createdAt", "createdAt", { unique: false });
          store.createIndex("origin", "origin", { unique: false });
        }
      };
    });
  }

  async saveOrder(order: OrderWithItems): Promise<void> {
    if (!this.db) throw new Error("Database not initialized");

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([ORDERS_STORE], "readwrite");
      const store = transaction.objectStore(ORDERS_STORE);
      const request = store.put(order);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async getOrders(): Promise<OrderWithItems[]> {
    if (!this.db) throw new Error("Database not initialized");

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([ORDERS_STORE], "readonly");
      const store = transaction.objectStore(ORDERS_STORE);
      const request = store.getAll();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  async getOrder(id: string): Promise<OrderWithItems | undefined> {
    if (!this.db) throw new Error("Database not initialized");

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([ORDERS_STORE], "readonly");
      const store = transaction.objectStore(ORDERS_STORE);
      const request = store.get(id);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }

  async deleteOrder(id: string): Promise<void> {
    if (!this.db) throw new Error("Database not initialized");

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([ORDERS_STORE], "readwrite");
      const store = transaction.objectStore(ORDERS_STORE);
      const request = store.delete(id);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async clearAll(): Promise<void> {
    if (!this.db) throw new Error("Database not initialized");

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([ORDERS_STORE], "readwrite");
      const store = transaction.objectStore(ORDERS_STORE);
      const request = store.clear();

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve();
    });
  }

  async syncWithServer(orders: OrderWithItems[]): Promise<void> {
    if (!this.db) throw new Error("Database not initialized");

    // Clear existing data and save new data
    await this.clearAll();
    
    for (const order of orders) {
      await this.saveOrder(order);
    }
  }
}

export const indexedDB = new IndexedDBManager();
