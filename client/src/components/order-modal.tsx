import { useState, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useCreateOrder, useUpdateOrder } from "@/hooks/use-orders";
import { useToast } from "@/hooks/use-toast";
import { OrderWithItems } from "@shared/schema";

const orderItemSchema = z.object({
  productName: z.string().min(1, "Nome do produto é obrigatório"),
  category: z.enum(["papelaria", "mdf", "sublimacao"], { required_error: "Categoria é obrigatória" }),
  quantity: z.number().min(1, "Quantidade deve ser maior que 0"),
  unitValue: z.string().min(1, "Valor unitário é obrigatório"),
});

const orderFormSchema = z.object({
  customerName: z.string().min(1, "Nome do cliente é obrigatório"),
  customerPhone: z.string().min(1, "Telefone é obrigatório"),
  origin: z.enum(["whatsapp", "messenger", "instagram"], { required_error: "Origem é obrigatória" }),
  items: z.array(orderItemSchema).min(1, "Pelo menos um item é obrigatório"),
  paidValue: z.string().default("0"),
  inProduction: z.boolean().default(false),
  ready: z.boolean().default(false),
  delivered: z.boolean().default(false),
  paid: z.boolean().default(false),
});

type OrderFormData = z.infer<typeof orderFormSchema>;

interface OrderModalProps {
  open: boolean;
  onClose: () => void;
  order?: OrderWithItems;
}

export function OrderModal({ open, onClose, order }: OrderModalProps) {
  const [totalValue, setTotalValue] = useState(0);
  const [remainingValue, setRemainingValue] = useState(0);
  const createOrder = useCreateOrder();
  const updateOrder = useUpdateOrder();
  const { toast } = useToast();

  const form = useForm<OrderFormData>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      customerName: "",
      customerPhone: "",
      origin: undefined,
      items: [{ productName: "", category: undefined, quantity: 1, unitValue: "" }],
      paidValue: "0",
      inProduction: false,
      ready: false,
      delivered: false,
      paid: false,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  useEffect(() => {
    if (order) {
      form.reset({
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        origin: order.origin as any,
        items: order.items.map(item => ({
          productName: item.productName,
          category: item.category as any,
          quantity: item.quantity,
          unitValue: parseFloat(item.unitValue).toFixed(2),
        })),
        paidValue: parseFloat(order.paidValue || "0").toFixed(2),
        inProduction: order.inProduction || false,
        ready: order.ready || false,
        delivered: order.delivered || false,
        paid: order.paid || false,
      });
    } else {
      form.reset({
        customerName: "",
        customerPhone: "",
        origin: undefined,
        items: [{ productName: "", category: undefined, quantity: 1, unitValue: "" }],
        paidValue: "0",
        inProduction: false,
        ready: false,
        delivered: false,
        paid: false,
      });
    }
  }, [order, form]);

  // Calculate totals
  useEffect(() => {
    const items = form.watch("items");
    const paidValue = parseFloat(form.watch("paidValue") || "0");
    const isPaid = form.watch("paid");
    
    const total = items.reduce((acc, item) => {
      const unitValue = parseFloat(item.unitValue || "0");
      return acc + (unitValue * item.quantity);
    }, 0);
    
    setTotalValue(total);
    setRemainingValue(isPaid ? 0 : Math.max(0, total - paidValue));
  }, [form.watch("items"), form.watch("paidValue"), form.watch("paid")]);

  // Update paid value when marked as paid
  useEffect(() => {
    if (form.watch("paid")) {
      form.setValue("paidValue", totalValue.toFixed(2));
    }
  }, [form.watch("paid"), totalValue, form]);

  const formatCurrency = (value: string) => {
    // Remove non-digits except comma and dot
    const cleaned = value.replace(/[^\d,\.]/g, "");
    
    // If no decimal separator, treat as whole number
    if (!cleaned.includes(",") && !cleaned.includes(".")) {
      return cleaned;
    }
    
    // Handle comma as decimal separator
    if (cleaned.includes(",")) {
      const parts = cleaned.split(",");
      if (parts.length === 2) {
        return `${parts[0]}.${parts[1].substring(0, 2)}`;
      }
    }
    
    return cleaned;
  };

  const onSubmit = async (data: OrderFormData) => {
    try {
      const orderData = {
        customerName: data.customerName,
        customerPhone: data.customerPhone,
        origin: data.origin,
        totalValue: totalValue.toFixed(2),
        paidValue: data.paidValue,
        remainingValue: remainingValue.toFixed(2),
        inProduction: data.inProduction,
        ready: data.ready,
        delivered: data.delivered,
        paid: data.paid,
      };

      const items = data.items.map(item => ({
        productName: item.productName,
        category: item.category,
        quantity: item.quantity,
        unitValue: item.unitValue,
        totalValue: (parseFloat(item.unitValue) * item.quantity).toFixed(2),
      }));

      if (order) {
        await updateOrder.mutateAsync({ 
          id: order.id, 
          updates: orderData 
        });
        toast({
          title: "Pedido atualizado",
          description: "O pedido foi atualizado com sucesso.",
        });
      } else {
        await createOrder.mutateAsync({ 
          order: orderData, 
          items 
        });
        toast({
          title: "Pedido criado",
          description: "O pedido foi criado com sucesso.",
        });
      }
      
      onClose();
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível salvar o pedido.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-screen overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-gray-900">
            {order ? "Editar Pedido" : "Novo Pedido"}
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Customer Information */}
            <div className="bg-gray-50 p-4 rounded-xl">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Dados do Cliente</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="customerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome do Cliente</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="Digite o nome completo" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="customerPhone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Telefone</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="(11) 99999-9999" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Order Origin */}
            <div className="bg-gray-50 p-4 rounded-xl">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Origem do Pedido</h3>
              <FormField
                control={form.control}
                name="origin"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <div className="flex flex-wrap gap-3">
                        {[
                          { value: "whatsapp" as const, label: "WhatsApp", icon: "fab fa-whatsapp", color: "bg-success" },
                          { value: "messenger" as const, label: "Messenger", icon: "fab fa-facebook-messenger", color: "bg-blue-600" },
                          { value: "instagram" as const, label: "Instagram", icon: "fab fa-instagram", color: "bg-pink-600" },
                        ].map((option) => (
                          <label key={option.value} className="flex items-center cursor-pointer">
                            <input
                              type="radio"
                              value={option.value}
                              checked={field.value === option.value}
                              onChange={() => field.onChange(option.value)}
                              className="sr-only"
                            />
                            <div className={`px-4 py-2 border-2 rounded-lg transition-all ${
                              field.value === option.value 
                                ? `${option.color} border-current text-white` 
                                : "border-gray-400 bg-gray-200 text-gray-800 hover:bg-gray-300"
                            }`}>
                              <i className={`${option.icon} mr-2`} />
                              {option.label}
                            </div>
                          </label>
                        ))}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Products Section */}
            <div className="bg-gray-50 p-4 rounded-xl">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">Produtos</h3>
                <Button
                  type="button"
                  onClick={() => append({ productName: "", category: undefined, quantity: 1, unitValue: "" })}
                  className="bg-primary text-white hover:bg-blue-600"
                >
                  <i className="fas fa-plus mr-2" />
                  Adicionar Item
                </Button>
              </div>

              <div className="space-y-4">
                {fields.map((field, index) => (
                  <div key={field.id} className="bg-white p-4 rounded-lg border border-gray-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                      <FormField
                        control={form.control}
                        name={`items.${index}.productName`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Produto</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Nome do produto" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`items.${index}.category`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Categoria</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecione..." />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="papelaria">Papelaria</SelectItem>
                                <SelectItem value="mdf">MDF</SelectItem>
                                <SelectItem value="sublimacao">Sublimação</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`items.${index}.quantity`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Quantidade</FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                {...field}
                                onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`items.${index}.unitValue`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Valor Unitário</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder="0"
                                className="currency-input"
                                onChange={(e) => field.onChange(formatCurrency(e.target.value))}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="destructive"
                          onClick={() => remove(index)}
                          disabled={fields.length === 1}
                          className="w-full"
                        >
                          <i className="fas fa-trash" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium text-gray-600">Total do Item:</span>
                        <span className="text-lg font-semibold text-gray-900">
                          R$ {((parseFloat(form.watch(`items.${index}.unitValue`) || "0")) * form.watch(`items.${index}.quantity`)).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Information */}
            <div className="bg-gray-50 p-4 rounded-xl">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Informações de Pagamento</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Valor Total</label>
                  <Input value={`R$ ${totalValue.toFixed(2)}`} readOnly className="bg-gray-100" />
                </div>
                <FormField
                  control={form.control}
                  name="paidValue"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Valor Pago</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="0"
                          className="currency-input"
                          onChange={(e) => field.onChange(formatCurrency(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Valor Restante</label>
                  <Input value={`R$ ${remainingValue.toFixed(2)}`} readOnly className="bg-gray-100" />
                </div>
              </div>
            </div>

            {/* Status Flags */}
            <div className="bg-gray-50 p-4 rounded-xl">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Status do Pedido</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { name: "inProduction", label: "Em Produção", icon: "fas fa-cog", color: "primary" },
                  { name: "ready", label: "Pronto", icon: "fas fa-clock", color: "warning" },
                  { name: "delivered", label: "Retirado", icon: "fas fa-check-circle", color: "success" },
                  { name: "paid", label: "Pago", icon: "fas fa-dollar-sign", color: "secondary" },
                ].map((status) => (
                  <FormField
                    key={status.name}
                    control={form.control}
                    name={status.name as any}
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <label className="flex items-center cursor-pointer">
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className="sr-only"
                            />
                            <div className={`w-full p-3 border-2 rounded-lg transition-all text-center ${
                              field.value 
                                ? `border-${status.color} bg-${status.color} text-white` 
                                : "border-gray-300 text-gray-600"
                            }`}>
                              <i className={`${status.icon} block mb-1`} />
                              <span className="text-xs">{status.label}</span>
                            </div>
                          </label>
                        </FormControl>
                      </FormItem>
                    )}
                  />
                ))}
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
              <Button type="button" variant="outline" onClick={onClose}>
                Cancelar
              </Button>
              <Button 
                type="submit" 
                className="bg-primary text-white hover:bg-blue-600"
                disabled={createOrder.isPending || updateOrder.isPending}
              >
                <i className="fas fa-save mr-2" />
                {order ? "Atualizar" : "Salvar"} Pedido
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
