import React from "react";
import { X } from "lucide-react";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

export function CartItem({ item, updateItem, removeItem, getImgUrl }) {
  return (
    <div className="flex flex-col border border-[#E0E0E0] rounded-lg overflow-hidden bg-white shadow-sm">
      <div className="flex items-center gap-3 p-3">
        <img
          src={getImgUrl(item.image)}
          alt={item.name}
          className="w-12 h-12 object-cover rounded border border-[#E0E0E0]"
        />
        <div className="flex-1 min-w-0">
          <div className="text-[#212529] truncate font-semibold text-sm">
            {item.name}
          </div>
          <div className="flex gap-2 mt-1">
            <Input
              type="number"
              value={item.quantity}
              onChange={(e) =>
                updateItem(item.cartItemId, "quantity", e.target.value)
              }
              className="w-16 h-7 text-xs"
              min="1"
            />
            <Input
              type="number"
              value={item.price}
              onChange={(e) =>
                updateItem(item.cartItemId, "price", e.target.value)
              }
              className="w-20 h-7 text-xs"
              min="0"
              step="0.01"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => removeItem(item.cartItemId)}
          className="text-[#DC3545] hover:bg-red-50 p-1.5 rounded-full transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {item.is_customizable && (
        <div className="bg-[#F8F9FA] border-t border-dashed border-[#E0E0E0] p-3 space-y-3">
          <div className="flex items-center gap-2">
            <div className="h-px bg-[#E0E0E0] flex-1"></div>
            <span className="text-[10px] font-bold text-[#6C757D] uppercase tracking-wider">
              Personalizacja
            </span>
            <div className="h-px bg-[#E0E0E0] flex-1"></div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px] text-[#6C757D] font-medium ml-0.5">
              Tekst graweru / dedykacja:
            </Label>
            <Input
              placeholder="Wpisz treść..."
              value={item.customizationText || ""}
              onChange={(e) =>
                updateItem(item.cartItemId, "customizationText", e.target.value)
              }
              className="h-8 text-sm bg-white"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px] text-[#6C757D] font-medium ml-0.5">
              Plik projektu (opcjonalnie):
            </Label>
            <Input
              type="file"
              onChange={(e) =>
                updateItem(
                  item.cartItemId,
                  "customizationFile",
                  e.target.files[0],
                )
              }
              className="h-9 text-xs bg-white pt-1 cursor-pointer file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-[10px] file:font-semibold file:bg-[#E9ECEF] file:text-[#495057]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
