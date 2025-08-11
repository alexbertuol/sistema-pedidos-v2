import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Sidebar } from "@/components/sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { OrdersTable } from "@/components/orders-table";
import { OrderModal } from "@/components/order-modal";
import { useOrders } from "@/hooks/use-orders";
import { OrderWithItems } from "@shared/schema";

export default function Orders() {
  const [location] = useLocation();
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderWithItems | undefined>();
  const { data: orders = [], isLoading } = useOrders();

  // Check if new order should be opened from URL param
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('new') === 'true') {
      setIsOrderModalOpen(true);
      // Clean up URL
      window.history.replaceState({}, '', '/orders');
    }
  }, [location]);

  const handleEditOrder = (order: OrderWithItems) => {
    setEditingOrder(order);
    setIsOrderModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsOrderModalOpen(false);
    setEditingOrder(undefined);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Bar */}
      <nav className="bg-white shadow-md border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <i className="fas fa-clipboard-list text-primary text-2xl mr-3" />
              <h1 className="text-xl font-semibold text-gray-900">Sistema de Pedidos</h1>
            </div>
            <div className="flex items-center space-x-4">
              <button className="text-gray-600 hover:text-primary transition-colors">
                <i className="fas fa-bell text-lg" />
              </button>
              <button className="text-gray-600 hover:text-primary transition-colors">
                <i className="fas fa-user-circle text-xl" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex">
        <Sidebar />

        {/* Main Content */}
        <main className="flex-1 p-6 pb-20 md:pb-6">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Todos os Pedidos</h2>
          </div>

          {isLoading ? (
            <div className="text-center py-8">Carregando pedidos...</div>
          ) : (
            <OrdersTable orders={orders} onEditOrder={handleEditOrder} />
          )}
        </main>
      </div>

      {/* Floating Action Button */}
      <button 
        onClick={() => setIsOrderModalOpen(true)}
        className="fixed bottom-6 right-6 bg-primary text-white p-4 rounded-full floating-btn hover:bg-blue-600 transition-all transform hover:scale-105 z-50 md:hidden"
      >
        <i className="fas fa-plus text-xl" />
      </button>

      <MobileNav />
      
      <OrderModal 
        open={isOrderModalOpen} 
        onClose={handleCloseModal}
        order={editingOrder}
      />
    </div>
  );
}
