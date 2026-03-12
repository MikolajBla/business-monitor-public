import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import {
  Menu,
  X,
  LayoutDashboard,
  ShoppingCart,
  Package,
  ClipboardList,
  PlusSquare,
  History,
  LogOut,
} from "lucide-react";

import { supabase } from "../lib/supabase";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

function Nav() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const queryClient = useQueryClient();

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      queryClient.clear();

      toast.success("Wylogowano pomyślnie");
    } catch (error) {
      toast.error("Błąd podczas wylogowywania");
      console.error(error);
    }
  };

  const links = [
    { path: "/", label: "Dashboard", icon: LayoutDashboard },
    {
      path: "/add-order",
      label: "Dodaj Zamówienie (Sprzedaż)",
      icon: ShoppingCart,
    },
    { path: "/purchases", label: "Dodaj Dostawę", icon: Package },
    { path: "/purchase-history", label: "Historia Zakupów", icon: History },
    { path: "/orders", label: "Zarządzaj Zamówieniami", icon: ClipboardList },
    { path: "/add-product", label: "Dodaj Produkt", icon: PlusSquare },
  ];

  return (
    <nav className="bg-white border-b border-[#E0E0E0]">
      <div className="max-w-[1400px] mx-auto px-6">
        <div className="flex items-center justify-between">
          <div className="py-4">
            <h1 className="text-[#007BFF] font-semibold text-xl">
              Business monitor
            </h1>
          </div>

          <div className="hidden lg:flex lg:gap-1 lg:flex-1">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;

              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center gap-2 px-4 py-4 border-b-2 font-medium transition-colors ${
                    isActive
                      ? "border-[#007BFF] text-[#007BFF]"
                      : "border-transparent text-[#6C757D] hover:text-[#212529] hover:border-[#E0E0E0]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{link.label}</span>
                </Link>
              );
            })}

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 ml-4 px-4 py-2 text-[#DC3545] hover:bg-[#DC3545]/10 rounded-md font-medium transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Wyloguj</span>
            </button>
          </div>

          <div className="lg:hidden">
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
              {isMobileMenuOpen ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="lg:hidden absolute w-full bg-white shadow-xl border-b border-[#E0E0E0]">
          <div className="flex flex-col p-4">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`flex items-center gap-2 p-3 rounded-md font-medium transition-colors ${
                    isActive
                      ? "bg-[#007BFF]/10 text-[#007BFF]"
                      : "text-[#6C757D] hover:bg-gray-100 hover:text-[#212529]"
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{link.label}</span>
                </Link>
              );
            })}

            <button
              onClick={() => {
                handleLogout();
                setIsMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 p-3 mt-4 border-t border-[#E0E0E0] text-[#DC3545] hover:bg-[#DC3545]/10 font-medium rounded-md w-full text-left transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Wyloguj</span>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}

export default Nav;
