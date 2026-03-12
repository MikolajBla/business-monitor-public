import { ExternalLink, Package } from "lucide-react";
import BetterSelect from "./BetterSelect";
import React from "react";
import { getImgUrl, getLabelUrl, getCustomizationUrl } from "../utils/storage";

export function OrderCard({ order, onStatusChange, statusStates }) {
  const statusOptions = React.useMemo(() => {
    return statusStates.map((state) => ({
      id: state.name,
      name: state.name,
    }));
  }, [statusStates]);

  const handleSelectChange = (newStatusObject) => {
    if (newStatusObject) {
      onStatusChange(order.order_id, newStatusObject.id);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-[#E0E0E0] p-4 space-y-3 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[#007BFF] font-semibold">
            #{order.order_id}
          </span>
          {order.platformImage && (
            <img
              src={order.platformImage}
              alt={order.platform}
              className="w-5 h-5 object-contain"
            />
          )}
          <span className="text-[#6C757D]">{order.platform}</span>
        </div>
        <span className="text-[#6C757D] text-sm">{order.date}</span>
      </div>

      <div className="space-y-1">
        <div className="flex items-center gap-2 text-[#212529]">
          <Package className="w-4 h-4 text-[#6C757D]" />
          <span>
            {order.country}, {order.city}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {order.shipping_company_obj?.img && (
            <img
              src={order.shipping_company_obj.img}
              alt={order.shipping_company_obj.name}
              className="w-5 h-5 object-contain"
            />
          )}
          <span className="text-[#212529] font-medium">
            {order.shipping_company_obj?.name}
          </span>

          {order.shipping_label &&
            (order.shipping_company_obj.sendingLabel ? (
              <a
                href={getLabelUrl(order.shipping_label)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#007BFF] hover:underline flex items-center gap-1 ml-auto text-sm font-medium"
              >
                Pobierz etykietę
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <span className="text-[#6C757D] ml-auto text-sm font-medium">
                {order.shipping_label}
              </span>
            ))}
        </div>
      </div>

      <div className="pt-2 border-t border-[#E0E0E0]">
        <div className="text-[#6C757D] text-sm mb-3">
          Produkty w zamówieniu:
        </div>
        <div className="space-y-2 mb-3">
          {order.items?.map((product, index) => (
            <div
              key={index}
              className="flex items-center gap-2 bg-[#F8F9FA] p-2 rounded"
            >
              <img
                src={getImgUrl(product.img)}
                alt={product.name}
                className="w-10 h-10 object-cover rounded border border-[#E0E0E0] flex-shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="text-[#212529] truncate font-medium">
                  {product.name}
                </div>
                <div className="text-[#6C757D] text-sm">
                  {product.quantity} szt. × {Number(product.price).toFixed(2)}{" "}
                  PLN
                </div>

                <div className="mt-3 pt-2  border-[#E0E0E0] space-y-2">
                  {product.customization_text && (
                    <div className="bg-white p-2 rounded border border-[#F1F3F5] flex flex-col shadow-sm">
                      <span className="text-[10px] font-bold text-[#6C757D] uppercase tracking-wider leading-none mb-1">
                        Personalizacja:
                      </span>
                      <span className="text-sm text-[#212529] font-medium italic">
                        {product.customization_text}
                      </span>
                    </div>
                  )}

                  {product.customization_file && (
                    <a
                      href={getCustomizationUrl(product.customization_file)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 w-full bg-[#E7F1FF] text-[#0056b3] py-2 rounded-md border border-[#B8D7FF] text-[11px] font-bold uppercase hover:bg-[#D1E5FF] transition-all shadow-sm"
                    >
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2.5"
                          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                        />
                      </svg>
                      Pobierz projekt (Plik)
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {(order.platform_fees !== 0 ||
          order.shipping_income !== 0 ||
          order.shipping_cost !== 0) && (
          <div className="mb-3 pb-3 border-b border-[#E0E0E0] text-sm space-y-1">
            <div className="flex justify-between items-center text-[#6C757D]">
              <span>Prowizja:</span>
              <span className="text-[#DC3545] font-medium">
                -{Number(order.platform_fees || 0).toFixed(2)} PLN
              </span>
            </div>
            <div className="flex justify-between items-center text-[#6C757D]">
              <span>Koszt wysyłki (Etykieta):</span>
              <span className="text-[#DC3545] font-medium">
                -{Number(order.shipping_cost || 0).toFixed(2)} PLN
              </span>
            </div>
            <div className="flex justify-between items-center text-[#6C757D]">
              <span>Wpływ za wysyłkę:</span>
              <span className="text-[#16a34aff] font-medium">
                +{Number(order.shipping_income || 0).toFixed(2)} PLN
              </span>
            </div>
          </div>
        )}

        <div className="text-[#212529] font-semibold mb-3 pb-3 border-b border-[#E0E0E0] flex justify-between items-center">
          <span>Wartość końcowa:</span>
          <span className="text-[#007BFF] text-lg">
            {Number(
              order.value - order.shipping_cost - order.platform_fees,
            ).toFixed(2)}
            PLN
          </span>
        </div>

        <BetterSelect
          options={statusOptions}
          value={order.status}
          onChange={handleSelectChange}
          placeholder="Zmień status"
          clearable={false}
        />
      </div>
    </div>
  );
}
