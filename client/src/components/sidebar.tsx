import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Principal", href: "/", icon: "fas fa-home" },
  { name: "Novo Pedido", href: "/orders?new=true", icon: "fas fa-plus-circle" },
  { name: "Todos os Pedidos", href: "/orders", icon: "fas fa-list" },
  { name: "Relatórios", href: "/reports", icon: "fas fa-chart-bar" },
  { name: "Backup", href: "/backup", icon: "fas fa-download" },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="w-64 bg-white shadow-md h-screen sticky top-16 hidden md:block">
      <nav className="mt-5 px-2">
        {navigation.map((item) => {
          const isActive = location === item.href || (item.href === "/" && location === "/");
          
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "group flex items-center px-4 py-3 text-sm font-medium rounded-lg mb-2 transition-colors",
                isActive
                  ? "text-primary bg-blue-50"
                  : "text-gray-600 hover:bg-gray-50"
              )}
            >
              <i className={`${item.icon} mr-3`} />
              {item.name}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
