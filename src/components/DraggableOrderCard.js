import React from "react";
import { useDrag } from "react-dnd";
import { OrderCard } from "./OrderCard";
import { ITEM_TYPE } from "../constants/orders";

export function DraggableOrderCard({
  order,
  onStatusChange,
  getImgUrl,
  statusStates,
}) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: ITEM_TYPE,
    item: { id: order.order_id, status: order.status },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  return (
    <div
      ref={drag}
      style={{ opacity: isDragging ? 0.5 : 1 }}
      className="cursor-move"
    >
      <OrderCard
        order={order}
        onStatusChange={onStatusChange}
        getImgUrl={getImgUrl}
        statusStates={statusStates}
      />
    </div>
  );
}
