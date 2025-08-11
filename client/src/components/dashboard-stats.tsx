import { useStats } from "@/hooks/use-stats";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardStats() {
  const { data: stats, isLoading } = useStats();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="card-shadow">
            <CardContent className="p-6">
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-8 w-16" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const statCards = [
    {
      title: "Em Produção",
      value: stats.inProduction,
      icon: "fas fa-cog",
      color: "primary",
    },
    {
      title: "Prontos",
      value: stats.ready,
      icon: "fas fa-clock",
      color: "warning",
    },
    {
      title: "Retirados",
      value: stats.delivered,
      icon: "fas fa-check-circle",
      color: "success",
    },
    {
      title: "Faturamento Mensal",
      value: `R$ ${stats.totalRevenue.toFixed(2)}`,
      icon: "fas fa-dollar-sign",
      color: "secondary",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {statCards.map((card, index) => (
        <Card key={index} className="card-shadow hover:shadow-lg transition-shadow">
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className={`p-3 rounded-lg bg-${card.color} bg-opacity-10`}>
                <i className={`${card.icon} text-${card.color} text-xl`} />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">{card.title}</p>
                <p className="text-2xl font-semibold text-gray-900">{card.value}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
