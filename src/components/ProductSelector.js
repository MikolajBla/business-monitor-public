// src/components/ProductSelector.js
import React, { useState, useMemo } from "react";
import { Plus } from "lucide-react";
import { Input } from "./ui/input";
import { Button } from "./ui/button";

const ProductTable = ({
  title,
  products,
  onAction,
  getImgUrl,
  isInventoryView = true,
}) => {
  if (!products || products.length === 0) return null;

  return (
    <div className="bg-white rounded-lg border border-[#E0E0E0] p-6 shadow-sm max-h-[500px] overflow-y-auto custom-scrollbar mb-8">
      <h2 className="text-[#212529] mb-4 text-xl font-semibold capitalize">
        {title}
      </h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[#E0E0E0]">
              <th className="text-left py-3 px-2 text-[#6C757D] font-semibold w-16">
                Zdjęcie
              </th>
              <th className="text-left py-3 px-2 text-[#6C757D] font-semibold">
                Nazwa
              </th>
              {isInventoryView ? (
                <>
                  <th className="text-left py-3 px-2 text-[#6C757D] font-semibold">
                    Stan
                  </th>
                  <th className="text-left py-3 px-2 text-[#6C757D] font-semibold">
                    Sprzedane
                  </th>
                </>
              ) : (
                <th className="text-left py-3 px-2 text-[#6C757D] font-semibold">
                  Opis
                </th>
              )}
              <th className="text-left py-3 px-2 text-[#6C757D] font-semibold w-20">
                Akcja
              </th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr
                key={product.id}
                className="border-b border-[#E0E0E0] last:border-0 hover:bg-gray-50 transition-colors"
              >
                <td className="py-3 px-2">
                  <img
                    src={getImgUrl(product.img)}
                    alt={product.name}
                    className="w-12 h-12 object-cover rounded border border-[#E0E0E0]"
                  />
                </td>
                <td className="py-3 px-2 text-[#212529] font-medium">
                  {product.name}
                </td>
                {isInventoryView ? (
                  <>
                    <td className="py-3 px-2">
                      <span
                        className={
                          product.remaining <= 0
                            ? "text-[#DC3545] font-bold"
                            : "text-[#212529]"
                        }
                      >
                        {product.remaining} szt.
                      </span>
                    </td>
                    <td className="py-3 px-2 text-[#6C757D]">
                      {product.sold} szt.
                    </td>
                  </>
                ) : (
                  <td className="py-3 px-2 text-[#6C757D] text-sm">
                    {product.description || "-"}
                  </td>
                )}
                <td className="py-3 px-2">
                  <Button
                    size="sm"
                    onClick={() => onAction(product)}
                    className="hover:scale-105 transition-transform"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export function ProductSelector({
  products,
  onAddProduct,
  getImgUrl,
  showNonSale = false,
}) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredProducts = useMemo(() => {
    return products.filter((p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [products, searchTerm]);

  const groupedCategories = useMemo(() => {
    const categories = {};

    filteredProducts.forEach((product) => {
      if (product.is_for_sale) {
        const cat = product.category || "Inne";
        if (!categories[cat]) categories[cat] = [];
        categories[cat].push(product);
      }
    });

    return categories;
  }, [filteredProducts]);

  const nonSaleProducts = useMemo(() => {
    return filteredProducts.filter((p) => !p.is_for_sale);
  }, [filteredProducts]);

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-lg border border-[#E0E0E0] shadow-sm">
        <Input
          placeholder="Szukaj produktu..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-md"
        />
      </div>

      {Object.entries(groupedCategories).map(([categoryName, items]) => (
        <ProductTable
          key={categoryName}
          title={categoryName}
          products={items}
          onAction={onAddProduct}
          getImgUrl={getImgUrl}
          isInventoryView={true}
        />
      ))}

      {showNonSale && nonSaleProducts.length > 0 && (
        <ProductTable
          title="Materiały (Non-Sale)"
          products={nonSaleProducts}
          onAction={onAddProduct}
          getImgUrl={getImgUrl}
          isInventoryView={false}
        />
      )}

      {filteredProducts.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg border border-dashed border-[#E0E0E0] text-[#6C757D]">
          Nie znaleziono produktów pasujących do wyszukiwania.
        </div>
      )}
    </div>
  );
}
