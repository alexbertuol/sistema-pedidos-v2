import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sidebar } from "@/components/sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { DashboardStats } from "@/components/dashboard-stats";
import { OrdersTable } from "@/components/orders-table";
import { OrderModal } from "@/components/order-modal";
import { useOrders } from "@/hooks/use-orders";
import { useStats } from "@/hooks/use-stats";
import { OrderWithItems } from "@shared/schema";

export default function Dashboard() {
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<OrderWithItems | undefined>();
  const { data: orders = [], isLoading: ordersLoading } = useOrders();
  const { data: stats } = useStats();

  const handleEditOrder = (order: OrderWithItems) => {
    setEditingOrder(order);
    setIsOrderModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsOrderModalOpen(false);
    setEditingOrder(undefined);
  };

  const recentOrders = orders.slice(0, 10);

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
                {stats && stats.ready > 0 && (
                  <span className="ml-1 bg-destructive text-white text-xs rounded-full px-2 py-1">
                    {stats.ready}
                  </span>
                )}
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
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Principal</h2>
            <DashboardStats />
          </div>

          <OrdersTable orders={recentOrders} onEditOrder={handleEditOrder} />

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="card-shadow">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-gray-600">Por Categoria (Este Mês)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {stats && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-700">Papelaria</span>
                      <span className="text-sm font-semibold text-purple">
                        R$ {stats.categoryStats.papelaria.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-700">MDF</span>
                      <span className="text-sm font-semibold text-accent">
                        R$ {stats.categoryStats.mdf.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-700">Sublimação</span>
                      <span className="text-sm font-semibold text-info">
                        R$ {stats.categoryStats.sublimacao.toFixed(2)}
                      </span>
                    </div>
                    <hr className="my-2" />
                    <div className="flex justify-between items-center font-semibold">
                      <span className="text-gray-900">Total</span>
                      <span className="text-secondary">
                        R$ {(stats.categoryStats.papelaria + stats.categoryStats.mdf + stats.categoryStats.sublimacao).toFixed(2)}
                      </span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="card-shadow">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-gray-600">Por Origem (Este Mês)</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {stats && (
                  <>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-700 flex items-center">
                        <i className="fab fa-whatsapp text-success mr-2" />
                        WhatsApp
                      </span>
                      <span className="text-sm font-semibold">{stats.originStats.whatsapp} pedidos</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-700 flex items-center">
                        <i className="fab fa-facebook-messenger text-blue-600 mr-2" />
                        Messenger
                      </span>
                      <span className="text-sm font-semibold">{stats.originStats.messenger} pedidos</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-700 flex items-center">
                        <i className="fab fa-instagram text-pink-600 mr-2" />
                        Instagram
                      </span>
                      <span className="text-sm font-semibold">{stats.originStats.instagram} pedidos</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card className="card-shadow">
              <CardHeader>
                <CardTitle className="text-sm font-medium text-gray-600">Ações Rápidas</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  onClick={() => setIsOrderModalOpen(true)}
                  className="w-full bg-primary text-white hover:bg-blue-600"
                >
                  <i className="fas fa-plus mr-2" />
                  Novo Pedido
                </Button>
                <Link href="/reports">
                  <Button className="w-full bg-secondary text-white hover:bg-green-600">
                    <i className="fas fa-file-export mr-2" />
                    Exportar Relatório
                  </Button>
                </Link>
                <Link href="/backup">
                  <Button className="w-full bg-accent text-white hover:bg-orange-600">
                    <i className="fas fa-download mr-2" />
                    Fazer Backup
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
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
