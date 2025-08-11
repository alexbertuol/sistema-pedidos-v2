import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";

const navigation = [
  { name: "Home", href: "/", icon: "fas fa-home" },
  { name: "Novo", href: "/orders?new=true", icon: "fas fa-plus-circle" },
  { name: "Pedidos", href: "/orders", icon: "fas fa-list" },
  { name: "Relatórios", href: "/reports", icon: "fas fa-chart-bar" },
  { name: "Mais", href: "/backup", icon: "fas fa-cog" },
];

export function MobileNav() {
  const [location] = useLocation();

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white shadow-lg border-t border-gray-200 z-40">
      <div className="grid grid-cols-5 py-2">
        {navigation.map((item) => {
          const isActive = location === item.href || (item.href === "/" && location === "/");
          
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center p-2 transition-colors",
                isActive ? "text-primary" : "text-gray-600"
              )}
            >
              <i className={`${item.icon} text-lg`} />
              <span className="text-xs mt-1">{item.name}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
