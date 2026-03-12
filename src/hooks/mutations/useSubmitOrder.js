import { useMutation, useQueryClient } from "@tanstack/react-query";
import { orderSubmissionService } from "../../services/orderSubmissionService";
import { toast } from "sonner";

export function useSubmitOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => orderSubmissionService.submitNewOrder(payload),

    onSuccess: () => {
      toast.success("Zamówienie zostało pomyślnie dodane!");
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardKpis"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },

    onError: (error) => {
      console.error("Błąd podczas dodawania zamówienia:", error);
      toast.error(`Błąd: ${error.message}`);
    },
  });
}
