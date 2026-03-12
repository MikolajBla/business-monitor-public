import { useMutation, useQueryClient } from "@tanstack/react-query";
import { orderService } from "../../services/orderService";
import { toast } from "sonner";

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, newStatusName }) =>
      orderService.updateOrderStatus(orderId, newStatusName),

    onMutate: async ({ orderId, newStatusName }) => {
      await queryClient.cancelQueries({ queryKey: ["orders"] });

      const previousOrders = queryClient.getQueryData(["orders"]);

      if (previousOrders) {
        queryClient.setQueryData(["orders"], (oldOrders) =>
          oldOrders.map((order) =>
            order.order_id === orderId
              ? { ...order, status: newStatusName }
              : order,
          ),
        );
      }

      return { previousOrders };
    },

    onError: (err, context) => {
      if (context?.previousOrders) {
        queryClient.setQueryData(["orders"], context.previousOrders);
      }
      toast.error(`Błąd zmiany statusu: ${err.message}`);
    },

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
    },

    onSuccess: (_, { newStatusName }) => {
      toast.success(`Przeniesiono do: ${newStatusName}`);
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
