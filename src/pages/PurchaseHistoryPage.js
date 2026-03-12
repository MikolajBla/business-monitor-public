import React, { useState, useMemo } from "react";
import { Calendar, Search, Tag, FileText } from "lucide-react";
import { Input } from "../components/ui/input";
import BetterSelect from "../components/BetterSelect";
import { getImgUrl, getInvoiceUrl } from "../utils/storage";
import { usePurchaseHistory } from "../hooks/usePurchaseHistory";

export function PurchaseHistoryPage() {
  const { orders, loading } = usePurchaseHistory();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const categoryOptions = useMemo(() => {
    const cats = orders
      .flatMap((order) =>
        order.purchase_items.map((item) => item.products?.category),
      )
      .filter(Boolean);
    const uniqueCats = [...new Set(cats)];
    return uniqueCats.map((cat) => ({ id: cat, name: cat }));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch = order.purchase_items.some((item) =>
        item.products?.name.toLowerCase().includes(searchTerm.toLowerCase()),
      );

      const matchesCategory = selectedCategory
        ? order.purchase_items.some(
            (item) => item.products?.category === selectedCategory.id,
          )
        : true;

      const matchesFrom = dateFrom ? order.purchase_date >= dateFrom : true;
      const matchesTo = dateTo ? order.purchase_date <= dateTo : true;

      return matchesSearch && matchesCategory && matchesFrom && matchesTo;
    });
  }, [orders, searchTerm, selectedCategory, dateFrom, dateTo]);

  const totalSpent = filteredOrders.reduce(
    (acc, curr) => acc + (Number(curr.total_value) || 0),
    0,
  );

  const handleReset = () => {
    setSearchTerm("");
    setSelectedCategory(null);
    setDateFrom("");
    setDateTo("");
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] px-6 py-8">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-semibold text-[#212529]">
              Historia Dostaw i Zakupów
            </h1>
            <p className="text-[#6C757D]">
              Zarządzaj zgrupowanymi zamówieniami i dokumentami kosztowymi.
            </p>
          </div>
          <div className="bg-white p-4 rounded-lg border border-[#E0E0E0] shadow-sm text-right min-w-[200px]">
            <span className="text-[10px] font-bold text-[#6C757D] uppercase block mb-1 tracking-wider">
              Wartość przefiltrowana
            </span>
            <span className="text-xl font-bold text-[#007BFF]">
              {totalSpent.toFixed(2)} PLN
            </span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-lg border border-[#E0E0E0] shadow-sm mb-6 flex flex-wrap items-end gap-6">
          <div className="flex-1 min-w-[250px] space-y-1.5">
            <label className="text-[11px] font-bold text-[#6C757D] uppercase flex items-center gap-1.5">
              <Search className="w-3 h-3" /> Szukaj produktu w zamówieniach
            </label>
            <Input
              placeholder="Wyszukaj nazwę przedmiotu..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-10 bg-[#F8F9FA]"
            />
          </div>
          <div className="w-full sm:w-[220px] space-y-1.5">
            <label className="text-[11px] font-bold text-[#6C757D] uppercase flex items-center gap-1.5">
              <Tag className="w-3 h-3" /> Kategoria
            </label>
            <BetterSelect
              options={categoryOptions}
              value={selectedCategory}
              onChange={setSelectedCategory}
              placeholder="Wszystkie"
            />
          </div>
          <div className="w-full lg:w-auto min-w-[300px] space-y-1.5">
            <label className="text-[11px] font-bold text-[#6C757D] uppercase flex items-center gap-1.5">
              <Calendar className="w-3 h-3" /> Data zamówienia
            </label>
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-10 text-xs bg-[#F8F9FA] flex-1"
              />
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-10 text-xs bg-[#F8F9FA] flex-1"
              />
            </div>
          </div>
          <button
            onClick={handleReset}
            className="h-10 px-4 text-[#6C757D] hover:text-[#DC3545] text-sm font-medium"
          >
            Reset
          </button>
        </div>

        <div className="bg-white rounded-lg border border-[#E0E0E0] shadow-sm overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-[#F8F9FA] border-b border-[#E0E0E0]">
              <tr>
                <th className="py-4 px-6 text-[10px] font-bold text-[#6C757D] uppercase w-20">
                  ID
                </th>
                <th className="py-4 px-6 text-[10px] font-bold text-[#6C757D] uppercase">
                  Data i Źródło
                </th>
                <th className="py-4 px-6 text-[10px] font-bold text-[#6C757D] uppercase">
                  Zawartość (Pozycje)
                </th>
                <th className="py-4 px-6 text-[10px] font-bold text-[#6C757D] uppercase text-center">
                  Faktura
                </th>
                <th className="py-4 px-6 text-[10px] font-bold text-[#6C757D] uppercase text-right">
                  Suma PLN
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E0E0E0]">
              {loading ? (
                <tr>
                  <td colSpan="5" className="py-20 text-center text-[#6C757D]">
                    Ładowanie historii...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="5" className="py-20 text-center text-[#6C757D]">
                    Brak dokumentów spełniających kryteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-[#F8F9FA]/50 transition-colors align-top"
                  >
                    <td className="py-4 px-6">
                      <span className="text-[10px] font-mono font-bold text-gray-400">
                        #{order.id}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="text-sm font-bold text-[#212529]">
                        {order.purchase_date}
                      </div>
                      <div
                        className={`text-[10px] font-bold uppercase mt-1 px-2 py-0.5 rounded-full inline-block ${
                          order.platform === "Produkcja Własna"
                            ? "bg-green-50 text-green-600"
                            : "bg-blue-50 text-blue-600"
                        }`}
                      >
                        {order.platform}
                      </div>
                      {order.supplier && (
                        <div className="text-[10px] text-[#6C757D] mt-1 italic">
                          Dostawca: {order.supplier}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      <div className="space-y-3">
                        {order.purchase_items.map((item, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded border border-gray-100 overflow-hidden flex-shrink-0 bg-gray-50">
                              <img
                                src={getImgUrl(item.products?.img)}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="flex flex-col">
                              <span className="text-xs font-semibold text-[#495057]">
                                {item.quantity}x {item.products?.name}
                              </span>
                              <span className="text-[10px] text-gray-400">
                                Cena jedn.:{" "}
                                {Number(item.price_per_unit).toFixed(2)} zł
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="py-4 px-6 text-center">
                      {order.invoice_path ? (
                        <a
                          href={getInvoiceUrl(order.invoice_path)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 text-gray-700 rounded-md text-[10px] font-bold hover:bg-gray-200 transition-all"
                        >
                          <FileText className="w-3.5 h-3.5" /> POKAŻ
                        </a>
                      ) : (
                        <span className="text-[10px] text-gray-300 italic">
                          Brak pliku
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-right font-bold text-[#212529] text-sm">
                      {Number(order.total_value).toFixed(2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default PurchaseHistoryPage;
