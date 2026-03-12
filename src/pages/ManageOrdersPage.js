import React, { useMemo } from "react";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";

import { BoardColumn } from "../components/BoardColumn";
import { getImgUrl } from "../utils/storage";

import { useOrders } from "hooks/queries/useOrders";
import { useStatusStates } from "hooks/queries/useStatusStates";

import { useUpdateOrderStatus } from "../hooks/mutations/useUpdateOrderStatus";

function ManageOrdersPage() {
  const { data: orders = [] } = useOrders();
  const { data: statusStates = [] } = useStatusStates();

  const { mutate: updateStatus } = useUpdateOrderStatus();

  const handleStatusChange = (orderId, newStatus) => {
    updateStatus({ orderId, newStatusName: newStatus });
  };

  const columns = useMemo(() => {
    return statusStates.map((state) => ({
      status: state.name,
      title: state.name,
    }));
  }, [statusStates]);

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="min-h-screen bg-white">
        <div className="max-w-[1600px] mx-auto px-6 py-8">
          <div className="mb-8">
            <h1 className="text-[#212529] text-2xl font-semibold mb-2">
              Zarządzaj Zamówieniami
            </h1>
            <p className="text-[#6C757D]">
              Przeciągnij karty zamówień między kolumnami, aby zmienić ich
              status.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {columns.map((column) => (
              <BoardColumn
                key={column.status}
                status={column.status}
                title={column.title}
                orders={orders.filter(
                  (order) => order.status === column.status,
                )}
                onDrop={handleStatusChange}
                onStatusChange={handleStatusChange}
                getImgUrl={getImgUrl}
                statusStates={statusStates}
              />
            ))}
          </div>
        </div>
      </div>
    </DndProvider>
  );
}

export default ManageOrdersPage;
