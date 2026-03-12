import React from "react";

export function OrderSummary({
  platform,
  totalValue,
  shipmentCost,
  platformFees,
  realShipmentCostPln,
  isEuroPlatform,
  plnToEur,
  euroToPln,
}) {
  if (!platform?.shipping_cost) {
    return (
      <div className="flex justify-between items-center text-lg font-semibold mb-4">
        <span className="text-[#212529]">Wartość Zamówienia:</span>
        <span className="text-[#007BFF]">{totalValue.toFixed(2)} PLN</span>
      </div>
    );
  }

  const numericShipmentCost = Number(shipmentCost || 0);
  const numericPlatformFees = Number(platformFees || 0);
  const numericRealShipmentCostPln = Number(realShipmentCostPln || 0);

  const finalValue =
    totalValue +
    numericShipmentCost -
    numericPlatformFees -
    numericRealShipmentCostPln * (isEuroPlatform ? plnToEur : 1);

  return (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between text-gray-600">
        <span>Wartość przedmiotów:</span>
        <span className="font-medium">
          {totalValue.toFixed(2)} {platform.currency}
        </span>
      </div>

      <div className="flex justify-between text-green-600">
        <span>+ Wpłata za wysyłkę:</span>
        <span className="font-medium">
          + {numericShipmentCost.toFixed(2)} {platform.currency}
        </span>
      </div>

      <div className="flex justify-between text-red-500">
        <span>- Prowizje {platform.name}:</span>
        <span className="font-medium">
          - {numericPlatformFees.toFixed(2)} {platform.currency}
        </span>
      </div>

      <div className="flex justify-between text-red-500">
        <span className="flex items-center gap-1">
          - Koszt etykiety
          {platform.currency === "PLN" || (
            <span className="text-[10px] text-gray-400 bg-gray-100 px-1 rounded">
              ({numericRealShipmentCostPln.toFixed(2)} PLN)
            </span>
          )}
        </span>
        <span className="font-medium">
          -{" "}
          {(
            numericRealShipmentCostPln *
            (platform.currency === "EUR" ? plnToEur : 1)
          ).toFixed(2)}{" "}
          {platform.currency}
        </span>
      </div>

      <div className="flex justify-between items-center text-lg font-bold pt-3 border-t border-dashed border-gray-300 mt-2">
        <span className="text-[#212529]">Końcowa wartość:</span>
        <div className="text-right">
          <div className="text-[#007BFF]">
            {finalValue.toFixed(2)} {platform.currency}
          </div>
          {isEuroPlatform && (
            <div className="text-xs text-gray-400 font-normal">
              ≈ {(finalValue * euroToPln).toFixed(2)} PLN
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
