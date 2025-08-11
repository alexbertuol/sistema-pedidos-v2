import { useState } from "react";
import { Sidebar } from "@/components/sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useQueryClient } from "@tanstack/react-query";

export default function Backup() {
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const response = await fetch("/api/backup/export");
      if (!response.ok) throw new Error("Failed to export data");
      
      const data = await response.json();
      const dataStr = JSON.stringify(data, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = `backup_pedidos_${new Date().toISOString().split('T')[0]}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();

      toast({
        title: "Backup realizado",
        description: "O backup foi baixado com sucesso.",
      });
    } catch (error) {
      toast({
        title: "Erro no backup",
        description: "Não foi possível realizar o backup.",
        variant: "destructive",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      
      await apiRequest("POST", "/api/backup/import", data);
      
      // Invalidate all queries to refresh data
      queryClient.invalidateQueries();
      
      toast({
        title: "Backup restaurado",
        description: "Os dados foram restaurados com sucesso.",
      });
    } catch (error) {
      toast({
        title: "Erro na restauração",
        description: "Não foi possível restaurar o backup. Verifique se o arquivo está correto.",
        variant: "destructive",
      });
    } finally {
      setIsImporting(false);
      // Clear the input
      event.target.value = '';
    }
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
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Backup e Restauração</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
            {/* Export Backup */}
            <Card className="card-shadow">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <i className="fas fa-download text-secondary mr-3" />
                  Fazer Backup
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-600">
                  Faça o download de todos os seus dados de pedidos em um arquivo JSON. 
                  Este arquivo contém todos os pedidos, clientes e informações relacionadas.
                </p>
                <div className="bg-blue-50 p-3 rounded-lg">
                  <p className="text-xs text-blue-800">
                    <i className="fas fa-info-circle mr-1" />
                    Recomendamos fazer backup regularmente para proteger seus dados.
                  </p>
                </div>
                <Button 
                  onClick={handleExport}
                  disabled={isExporting}
                  className="w-full bg-secondary text-white hover:bg-green-600"
                >
                  {isExporting ? (
                    <>
                      <i className="fas fa-spinner fa-spin mr-2" />
                      Gerando Backup...
                    </>
                  ) : (
                    <>
                      <i className="fas fa-download mr-2" />
                      Baixar Backup
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Import Backup */}
            <Card className="card-shadow">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <i className="fas fa-upload text-accent mr-3" />
                  Restaurar Backup
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-gray-600">
                  Selecione um arquivo de backup para restaurar seus dados. 
                  Todos os dados atuais serão substituídos pelos dados do backup.
                </p>
                <div className="bg-red-50 p-3 rounded-lg">
                  <p className="text-xs text-red-800">
                    <i className="fas fa-exclamation-triangle mr-1" />
                    Atenção: Esta ação irá substituir todos os dados existentes.
                  </p>
                </div>
                <div className="relative">
                  <Input
                    type="file"
                    accept=".json"
                    onChange={handleImport}
                    disabled={isImporting}
                    className="cursor-pointer"
                  />
                  {isImporting && (
                    <div className="absolute inset-0 bg-white bg-opacity-50 flex items-center justify-center">
                      <i className="fas fa-spinner fa-spin text-accent" />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Instructions */}
          <Card className="card-shadow mt-6 max-w-4xl">
            <CardHeader>
              <CardTitle className="flex items-center">
                <i className="fas fa-question-circle text-info mr-3" />
                Como usar o Backup
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Para fazer backup:</h4>
                <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
                  <li>Clique em "Baixar Backup" para gerar e baixar o arquivo</li>
                  <li>Salve o arquivo em um local seguro (nuvem, pen drive, etc.)</li>
                  <li>Faça backups regulares para manter seus dados seguros</li>
                </ol>
              </div>
              
              <div>
                <h4 className="font-semibold text-gray-900 mb-2">Para restaurar backup:</h4>
                <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
                  <li>Tenha certeza de que o arquivo de backup está correto</li>
                  <li>Clique em "Escolher arquivo" e selecione o arquivo JSON</li>
                  <li>Os dados serão automaticamente restaurados</li>
                  <li>Aguarde a confirmação de sucesso</li>
                </ol>
              </div>

              <div className="bg-yellow-50 p-3 rounded-lg">
                <p className="text-xs text-yellow-800">
                  <i className="fas fa-lightbulb mr-1" />
                  Dica: O backup funciona offline. Mesmo sem internet, você pode fazer backup e restaurar dados localmente.
                </p>
              </div>
            </CardContent>
          </Card>
        </main>
      </div>

      <MobileNav />
    </div>
  );
}
