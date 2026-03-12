import React, { useRef } from "react";
import { useDrop } from "react-dnd";
import { useVirtualizer } from "@tanstack/react-virtual";
import { DraggableOrderCard } from "./DraggableOrderCard";
import { ITEM_TYPE, getStatusColor } from "../constants/orders";

export function BoardColumn({
  status,
  title,
  orders,
  onDrop,
  onStatusChange,
  getImgUrl,
  statusStates,
}) {
  const [{ isOver }, drop] = useDrop(() => ({
    accept: ITEM_TYPE,
    drop: (item) => {
      if (item.status !== status) {
        onDrop(item.id, status);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  }));

  const parentRef = useRef(null);

  const virtualizer = useVirtualizer({
    count: orders.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 180,
    overscan: 3,
  });

  return (
    <div
      ref={drop}
      className={`bg-[#F8F9FA] rounded-lg p-4 pt-0 flex flex-col h-[75vh] transition-colors ${
        isOver ? "ring-2 ring-[#007BFF] ring-opacity-50" : ""
      }`}
    >
      <div className="flex items-center bg-[#F8F9FA] py-5 gap-2 mb-2 rounded-lg shrink-0">
        <div
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: getStatusColor(status) }}
        />
        <h2 className="text-[#212529] font-semibold text-lg">{title}</h2>
        <span className="ml-auto bg-white text-[#6C757D] px-2 py-1 rounded-md font-bold text-sm">
          {orders.length}
        </span>
      </div>

      <div
        ref={parentRef}
        className="flex-1 overflow-y-auto custom-scrollbar pr-1"
      >
        {orders.length === 0 ? (
          <div className="text-center py-8 text-[#6C757D] bg-white bg-opacity-50 rounded-lg border-2 border-dashed border-[#E0E0E0]">
            Przeciągnij tutaj zamówienia
          </div>
        ) : (
          <div
            style={{
              height: `${virtualizer.getTotalSize()}px`,
              width: "100%",
              position: "relative",
            }}
          >
            {virtualizer.getVirtualItems().map((virtualItem) => {
              const order = orders[virtualItem.index];

              return (
                <div
                  key={order.order_id}
                  data-index={virtualItem.index}
                  ref={virtualizer.measureElement}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    transform: `translateY(${virtualItem.start}px)`,
                    paddingBottom: "12px",
                  }}
                >
                  <DraggableOrderCard
                    order={order}
                    onStatusChange={onStatusChange}
                    getImgUrl={getImgUrl}
                    statusStates={statusStates}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
