import React, { useMemo, useState, useEffect, useCallback } from "react";
import {
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  DollarSign,
  AlertTriangle,
  Package,
  Filter,
  Check,
} from "lucide-react";

import { toast } from "sonner";

import { dashboardService } from "../services/dashboardService";
import { getImgUrl } from "../utils/storage";

import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  LineElement,
  PointElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { useNavigate } from "react-router-dom";

import { useDashboardKpis } from "../hooks/queries/useDashboardKpis";
import { useMonthlyRevenue } from "../hooks/queries/useMonthlyRevenue";
import { useBestsellers } from "../hooks/queries/useBestsellers";
import { useOrders } from "../hooks/queries/useOrders";
import { useProducts } from "../hooks/queries/useProducts";
import { useTotalProfit } from "../hooks/queries/useTotalProfit";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
);

function Dashboard() {
  const { data: kpis = [] } = useDashboardKpis();
  const { data: initialRevenue = [] } = useMonthlyRevenue();
  const { data: products = [] } = useProducts();
  const { data: bestsellers = [] } = useBestsellers();
  const { data: orders = [] } = useOrders();
  const { data: totalProfit = [] } = useTotalProfit();

  const navigate = useNavigate();
  const [localRevenue, setLocalRevenue] = useState(initialRevenue);
  const [ignoredCategories, setIgnoredCategories] = useState([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const categories = useMemo(() => {
    const cats = products.map((p) => p.category).filter(Boolean);
    return [...new Set(cats)];
  }, [products]);

  const fetchFilteredStats = useCallback(async () => {
    try {
      const data = await dashboardService.getFinancialStats(ignoredCategories);
      if (data) setLocalRevenue(data);
    } catch (err) {
      console.error("Błąd filtrowania:", err);
      toast.error(err.message);
    }
  }, [ignoredCategories]);
  useEffect(() => {
    fetchFilteredStats();
  }, [fetchFilteredStats, initialRevenue]);

  const totalRevenue = kpis.total_revenue || 0;
  const previousRevenue = kpis.previous_total_revenue || 0;
  const orderCount = kpis.total_orders || 0;
  const averageOrderValue = kpis.average_order_value || 0;

  const revenueChange = useMemo(() => {
    if (previousRevenue === 0) {
      return totalRevenue > 0 ? 100.0 : 0.0;
    }
    return ((totalRevenue - previousRevenue) / previousRevenue) * 100;
  }, [totalRevenue, previousRevenue]);

  const lowStockCount = useMemo(
    () => products.filter((p) => p.is_for_sale && p.remaining <= 0).length,
    [products],
  );

  const recentOrders = useMemo(() => orders.slice(0, 5), [orders]);

  const chartData = useMemo(
    () => ({
      labels: localRevenue.map((item) => item.month_label),
      datasets: [
        {
          label: "Income",
          data: localRevenue.map((item) => item.income),
          borderColor: "#007BFF",
          backgroundColor: "#007BFF",
          cubicInterpolationMode: "monotone",
        },
        {
          label: "Cost",
          data: localRevenue.map((item) => item.cost),
          borderColor: "rgb(255, 99, 132)",
          backgroundColor: "rgb(255, 99, 132)",
          cubicInterpolationMode: "monotone",
        },
        {
          label: "Profit",
          data: localRevenue.map((item) => item.profit),
          borderColor: "rgb(255, 205, 86)",
          backgroundColor: "rgb(255, 205, 86)",
          cubicInterpolationMode: "monotone",
        },
      ],
    }),
    [localRevenue],
  );

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: true,
        position: "top",
      },
      tooltip: {},
    },
    scales: {
      x: {
        grid: {
          display: true,
          color: "#E0E0E0",
        },
      },
      y: {
        grid: {
          display: true,
          color: "#E0E0E0",
        },
        ticks: {
          color: "#6C757D",
        },
      },
    },
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        <h1 className="text-[#212529] text-2xl font-semibold mb-8">
          Dashboard
        </h1>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="bg-white rounded-lg border border-[#E0E0E0] p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[#6C757D]">Przychód (30 dni)</span>
              <DollarSign className="w-5 h-5 text-[#007BFF]" />
            </div>
            <div className="text-2xl font-bold text-[#212529] mb-2">
              {totalRevenue.toLocaleString(undefined, {
                minimumFractionDigits: 2,
              })}{" "}
              PLN
            </div>
            <div
              className={`flex items-center gap-1 text-sm ${
                revenueChange >= 0 ? "text-[#28A745]" : "text-[#DC3545]"
              }`}
            >
              {revenueChange >= 0 ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}

              <span>{Math.abs(revenueChange).toFixed(1)}%</span>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-[#E0E0E0] p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[#6C757D]">Całkowity Zysk</span>
              <DollarSign className="w-5 h-5 text-[#28A745]" />
            </div>
            <div className="text-2xl font-bold text-[#212529] mb-2">
              {totalProfit.toLocaleString(undefined, {
                minimumFractionDigits: 2,
              })}{" "}
              PLN
            </div>
            <div className="text-[#6C757D] text-sm">Przez cały okres</div>
          </div>

          <div className="bg-white rounded-lg border border-[#E0E0E0] p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[#6C757D]">Zamówienia (30 dni)</span>
              <ShoppingCart className="w-5 h-5 text-[#007BFF]" />
            </div>
            <div className="text-2xl font-bold text-[#212529] mb-2">
              {orderCount}
            </div>
            <div className="text-[#6C757D] text-sm">Nowych zamówień</div>
          </div>
          <div className="bg-white rounded-lg border border-[#E0E0E0] p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[#6C757D]">Średni Koszyk (AOV)</span>
              <DollarSign className="w-5 h-5 text-[#007BFF]" />
            </div>
            <div className="text-2xl font-bold text-[#212529] mb-2">
              {averageOrderValue.toFixed(2)} PLN
            </div>
            <div className="text-[#6C757D] text-sm">Na zamówienie</div>
          </div>
          <div className="bg-white rounded-lg border border-[#E0E0E0] p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[#6C757D]">Na wyczerpaniu</span>
              <AlertTriangle className="w-5 h-5 text-[#DC3545]" />
            </div>
            <div className="text-2xl font-bold text-[#212529] mb-2">
              {lowStockCount}
            </div>
            <div className="text-[#6C757D] text-sm">{`Produktów < 1 szt.`}</div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-[#E0E0E0] p-6 mb-8 shadow-sm">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div>
              <h2 className="text-xl font-semibold text-[#212529]">
                Obrót za miesiąc
              </h2>
              <p className="text-xs text-[#6C757D]">
                Koszty filtrowane według kategorii
              </p>
            </div>

            <div className="relative">
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-[#F8F9FA] border border-[#E0E0E0] rounded-md text-sm font-medium hover:bg-gray-100 transition-colors"
              >
                <Filter className="w-4 h-4" />
                Ignoruj kategorie ({ignoredCategories.length})
              </button>

              {isFilterOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E0E0E0] rounded-lg shadow-xl z-50 p-2">
                  <div className="text-[10px] font-bold text-[#6C757D] uppercase p-2 border-b mb-2">
                    Wybierz kategorie do wykluczenia:
                  </div>
                  <div className="max-h-48 overflow-y-auto">
                    {categories.map((cat) => (
                      <label
                        key={cat}
                        className="flex items-center gap-3 px-3 py-2 hover:bg-gray-50 rounded cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          className="hidden"
                          checked={ignoredCategories.includes(cat)}
                          onChange={() => {
                            setIgnoredCategories((prev) =>
                              prev.includes(cat)
                                ? prev.filter((c) => c !== cat)
                                : [...prev, cat],
                            );
                          }}
                        />
                        <div
                          className={`w-4 h-4 border rounded flex items-center justify-center transition-colors ${
                            ignoredCategories.includes(cat)
                              ? "bg-[#DC3545] border-[#DC3545]"
                              : "border-gray-300"
                          }`}
                        >
                          {ignoredCategories.includes(cat) && (
                            <Check className="w-3 h-3 text-white" />
                          )}
                        </div>
                        <span className="text-sm text-[#495057]">{cat}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="h-[350px]">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg border border-[#E0E0E0] p-6">
            <h2 className="text-xl font-semibold text-[#212529] mb-4">
              Bestsellery
            </h2>
            <div className="space-y-4">
              {bestsellers.map((product) => (
                <div key={product.id} className="flex items-center gap-4">
                  <img
                    src={getImgUrl(product.img)}
                    alt={product.name}
                    className="w-12 h-12 object-cover rounded border border-[#E0E0E0]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-[#212529] font-medium truncate">
                      {product.name}
                    </div>
                    <div className="text-[#6C757D]">
                      Sprzedano: {product.total_sold} szt.
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-lg border border-[#E0E0E0] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-[#212529]">
                Ostatnie Zamówienia
              </h2>
              <button
                onClick={() => navigate("/orders")}
                className="text-[#007BFF] hover:underline font-medium"
              >
                Zobacz wszystkie
              </button>
            </div>
            <div className="space-y-4">
              {recentOrders.map((order) => (
                <div
                  key={order.order_id}
                  className="flex items-center gap-4 pb-4 border-b border-[#E0E0E0] last:border-0"
                >
                  <Package className="w-8 h-8 text-[#007BFF]" />
                  <div className="flex-1 min-w-0">
                    <div className="text-[#212529] font-medium">
                      Zamówienie #{order.order_id}
                    </div>
                    <div className="text-[#6C757D]">
                      {order.city} • {order.date}
                    </div>
                  </div>
                  <div className="text-[#007BFF] font-medium">
                    {order.value.toFixed(2)} PLN
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
