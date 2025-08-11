import { OrderWithItems } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDeleteOrder, useUpdateOrder } from "@/hooks/use-orders";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

interface OrdersTableProps {
  orders: OrderWithItems[];
  onEditOrder?: (order: OrderWithItems) => void;
}

export function OrdersTable({ orders, onEditOrder }: OrdersTableProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const deleteOrder = useDeleteOrder();
  const updateOrder = useUpdateOrder();
  const { toast } = useToast();

  const filteredOrders = orders.filter(order => {
    if (categoryFilter === "all") return true;
    return order.items.some(item => item.category === categoryFilter);
  });

  const getStatusBadge = (order: OrderWithItems) => {
    const handleStatusClick = (newStatus: string) => {
      const updates: any = {
        inProduction: false,
        ready: false,
        delivered: false,
      };
      
      if (newStatus === "inProduction") updates.inProduction = true;
      else if (newStatus === "ready") updates.ready = true;
      else if (newStatus === "delivered") updates.delivered = true;
      
      handleStatusUpdate(order, "status", updates);
    };

    if (order.delivered) {
      return (
        <Badge 
          className="bg-success text-success-foreground status-chip cursor-pointer hover:opacity-80" 
          onClick={() => handleStatusClick("pending")}
          title="Clique para alterar status"
        >
          <i className="fas fa-check-circle mr-1" />Retirado
        </Badge>
      );
    }
    if (order.ready) {
      return (
        <Badge 
          className="bg-warning text-warning-foreground status-chip cursor-pointer hover:opacity-80" 
          onClick={() => handleStatusClick("delivered")}
          title="Clique para marcar como retirado"
        >
          <i className="fas fa-clock mr-1" />Pronto
        </Badge>
      );
    }
    if (order.inProduction) {
      return (
        <Badge 
          className="bg-primary text-primary-foreground status-chip cursor-pointer hover:opacity-80" 
          onClick={() => handleStatusClick("ready")}
          title="Clique para marcar como pronto"
        >
          <i className="fas fa-cog mr-1" />Em Produção
        </Badge>
      );
    }
    return (
      <Badge 
        variant="outline" 
        className="cursor-pointer hover:bg-gray-100" 
        onClick={() => handleStatusClick("inProduction")}
        title="Clique para iniciar produção"
      >
        Pendente
      </Badge>
    );
  };

  const getOriginBadge = (origin: string) => {
    const configs = {
      whatsapp: { icon: "fab fa-whatsapp", className: "bg-success text-success-foreground" },
      messenger: { icon: "fab fa-facebook-messenger", className: "bg-blue-600 text-white" },
      instagram: { icon: "fab fa-instagram", className: "bg-pink-600 text-white" },
    };
    
    const config = configs[origin as keyof typeof configs];
    if (!config) return <Badge variant="outline">{origin}</Badge>;
    
    return (
      <Badge className={config.className}>
        <i className={`${config.icon} mr-1`} />
        {origin.charAt(0).toUpperCase() + origin.slice(1)}
      </Badge>
    );
  };

  const getCategoryBadge = (category: string) => {
    const configs = {
      papelaria: { className: "bg-purple text-purple-foreground" },
      mdf: { className: "bg-accent text-accent-foreground" },
      sublimacao: { className: "bg-info text-info-foreground" },
    };
    
    const config = configs[category as keyof typeof configs];
    return (
      <Badge className={config?.className || ""}>
        {category.charAt(0).toUpperCase() + category.slice(1)}
      </Badge>
    );
  };

  const handleDelete = async (id: string) => {
    if (confirm("Tem certeza que deseja excluir este pedido?")) {
      try {
        await deleteOrder.mutateAsync(id);
        toast({
          title: "Pedido excluído",
          description: "O pedido foi excluído com sucesso.",
        });
      } catch (error) {
        toast({
          title: "Erro",
          description: "Não foi possível excluir o pedido.",
          variant: "destructive",
        });
      }
    }
  };

  const handleStatusUpdate = async (order: OrderWithItems, field: string, value: boolean | any) => {
    try {
      let updates: any;
      
      if (field === "status" && typeof value === "object") {
        // Handle multiple status updates
        updates = value;
      } else {
        updates = {
          [field]: value,
        };
      }

      // If marking as paid, update remaining value to 0
      if (field === "paid" && value) {
        updates.paidValue = order.totalValue;
        updates.remainingValue = "0";
      }

      await updateOrder.mutateAsync({ id: order.id, updates });
      
      toast({
        title: "Status atualizado",
        description: "O status do pedido foi atualizado com sucesso.",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o status.",
        variant: "destructive",
      });
    }
  };

  return (
    <Card className="card-shadow mb-8">
      <CardHeader className="border-b border-gray-200">
        <div className="flex justify-between items-center">
          <CardTitle className="text-lg font-semibold text-gray-900">Pedidos Recentes</CardTitle>
          <div className="flex space-x-2">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filtrar categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="papelaria">Papelaria</SelectItem>
                <SelectItem value="mdf">MDF</SelectItem>
                <SelectItem value="sublimacao">Sublimação</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cliente</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Produto</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Categoria</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Origem</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Valor Total</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Restante</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Ações</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredOrders.map((order) => {
                const initials = order.customerName.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
                const remainingValue = parseFloat(order.remainingValue);
                
                return (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10">
                          <div className="h-10 w-10 rounded-full bg-primary bg-opacity-10 flex items-center justify-center">
                            <span className="text-primary font-semibold text-sm">{initials}</span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">{order.customerName}</div>
                          <div className="text-sm text-gray-500">{order.customerPhone}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {order.items.map(item => item.productName).join(", ")}
                      </div>
                      <div className="text-sm text-gray-500">
                        Qtd: {order.items.reduce((acc, item) => acc + item.quantity, 0)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-wrap gap-1">
                        {Array.from(new Set(order.items.map(item => item.category))).map(category => (
                          <div key={category}>{getCategoryBadge(category)}</div>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getOriginBadge(order.origin)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(order)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      R$ {parseFloat(order.totalValue).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <span className={remainingValue > 0 ? "text-destructive" : "text-success"}>
                        R$ {remainingValue.toFixed(2)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEditOrder?.(order)}
                          className="text-primary hover:text-blue-600"
                        >
                          <i className="fas fa-edit" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(order.id)}
                          className="text-destructive hover:text-red-600"
                        >
                          <i className="fas fa-trash" />
                        </Button>
                        {!order.paid && remainingValue > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleStatusUpdate(order, "paid", true)}
                            className="text-success hover:text-green-600"
                            title="Marcar como pago"
                          >
                            <i className="fas fa-dollar-sign" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredOrders.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            Nenhum pedido encontrado.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
