import { Sidebar } from "@/components/sidebar";
import { MobileNav } from "@/components/mobile-nav";
import { ReportsSection } from "@/components/reports-section";

export default function Reports() {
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
          <ReportsSection />
        </main>
      </div>

      <MobileNav />
    </div>
  );
}
