import { useStats, useMonthlyStats } from "@/hooks/use-stats";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useState } from "react";

export function ReportsSection() {
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
  
  const { data: monthlyStats, isLoading } = useMonthlyStats(selectedYear, selectedMonth);

  const months = [
    { value: 1, label: "Janeiro" },
    { value: 2, label: "Fevereiro" },
    { value: 3, label: "Março" },
    { value: 4, label: "Abril" },
    { value: 5, label: "Maio" },
    { value: 6, label: "Junho" },
    { value: 7, label: "Julho" },
    { value: 8, label: "Agosto" },
    { value: 9, label: "Setembro" },
    { value: 10, label: "Outubro" },
    { value: 11, label: "Novembro" },
    { value: 12, label: "Dezembro" },
  ];

  const generateYears = () => {
    const years = [];
    for (let year = 2020; year <= currentDate.getFullYear() + 1; year++) {
      years.push(year);
    }
    return years;
  };

  const exportReport = () => {
    if (!monthlyStats) return;

    const reportData = {
      periodo: `${months.find(m => m.value === selectedMonth)?.label} ${selectedYear}`,
      categorias: {
        papelaria: `R$ ${monthlyStats.categoryStats.papelaria.toFixed(2)}`,
        mdf: `R$ ${monthlyStats.categoryStats.mdf.toFixed(2)}`,
        sublimacao: `R$ ${monthlyStats.categoryStats.sublimacao.toFixed(2)}`,
        total: `R$ ${(monthlyStats.categoryStats.papelaria + monthlyStats.categoryStats.mdf + monthlyStats.categoryStats.sublimacao).toFixed(2)}`,
      },
      origem: {
        whatsapp: `${monthlyStats.originStats.whatsapp} pedidos`,
        messenger: `${monthlyStats.originStats.messenger} pedidos`,
        instagram: `${monthlyStats.originStats.instagram} pedidos`,
      },
      status: {
        em_producao: monthlyStats.inProduction,
        prontos: monthlyStats.ready,
        retirados: monthlyStats.delivered,
      }
    };

    const dataStr = JSON.stringify(reportData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `relatorio_${selectedYear}_${selectedMonth.toString().padStart(2, '0')}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  if (isLoading) {
    return <div>Carregando relatórios...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-4 items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Relatórios</h2>
        <div className="flex gap-2">
          <Select value={selectedMonth.toString()} onValueChange={(value) => setSelectedMonth(parseInt(value))}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((month) => (
                <SelectItem key={month.value} value={month.value.toString()}>
                  {month.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {generateYears().map((year) => (
                <SelectItem key={year} value={year.toString()}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={exportReport} className="bg-secondary text-white hover:bg-green-600">
            <i className="fas fa-file-export mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {monthlyStats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="card-shadow">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">Por Categoria</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700">Papelaria</span>
                <span className="text-sm font-semibold text-purple">
                  R$ {monthlyStats.categoryStats.papelaria.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700">MDF</span>
                <span className="text-sm font-semibold text-accent">
                  R$ {monthlyStats.categoryStats.mdf.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700">Sublimação</span>
                <span className="text-sm font-semibold text-info">
                  R$ {monthlyStats.categoryStats.sublimacao.toFixed(2)}
                </span>
              </div>
              <hr className="my-2" />
              <div className="flex justify-between items-center font-semibold">
                <span className="text-gray-900">Total</span>
                <span className="text-secondary">
                  R$ {(monthlyStats.categoryStats.papelaria + monthlyStats.categoryStats.mdf + monthlyStats.categoryStats.sublimacao).toFixed(2)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card className="card-shadow">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">Por Origem</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700 flex items-center">
                  <i className="fab fa-whatsapp text-success mr-2" />
                  WhatsApp
                </span>
                <span className="text-sm font-semibold">{monthlyStats.originStats.whatsapp} pedidos</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700 flex items-center">
                  <i className="fab fa-facebook-messenger text-blue-600 mr-2" />
                  Messenger
                </span>
                <span className="text-sm font-semibold">{monthlyStats.originStats.messenger} pedidos</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700 flex items-center">
                  <i className="fab fa-instagram text-pink-600 mr-2" />
                  Instagram
                </span>
                <span className="text-sm font-semibold">{monthlyStats.originStats.instagram} pedidos</span>
              </div>
            </CardContent>
          </Card>

          <Card className="card-shadow">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">Status dos Pedidos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700 flex items-center">
                  <i className="fas fa-cog text-primary mr-2" />
                  Em Produção
                </span>
                <span className="text-sm font-semibold">{monthlyStats.inProduction}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700 flex items-center">
                  <i className="fas fa-clock text-warning mr-2" />
                  Prontos
                </span>
                <span className="text-sm font-semibold">{monthlyStats.ready}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-700 flex items-center">
                  <i className="fas fa-check-circle text-success mr-2" />
                  Retirados
                </span>
                <span className="text-sm font-semibold">{monthlyStats.delivered}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
