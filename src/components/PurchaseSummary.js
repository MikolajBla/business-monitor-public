import React from "react";

export function PurchaseSummary({ totalItems, totalValue }) {
  if (totalItems === 0) return null;

  return (
    <div className="bg-[#F8F9FA] rounded-lg p-3 border border-[#E0E0E0] mb-4">
      <div className="space-y-1 text-[#6C757D]">
        <div className="flex justify-between">
          <span>Liczba produktów:</span>
          <span className="text-[#212529] font-medium">{totalItems} szt.</span>
        </div>
        <div className="flex justify-between border-t border-[#E0E0E0] pt-2 mt-2">
          <span className="font-semibold">Wartość całkowita:</span>
          <span className="text-[#007BFF] font-bold">
            {totalValue.toFixed(2)} PLN
          </span>
        </div>
      </div>
    </div>
  );
}
