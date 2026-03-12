import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";

export function usePurchaseHistory() {
  const { data: orders = [], isLoading: loading } = useQuery({
    queryKey: ["purchaseHistory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("purchase_orders")
        .select(
          `
            id,
            purchase_date,
            platform,
            supplier,
            total_value,
            invoice_path,
            purchase_items (
              quantity,
              price_per_unit,
              products (
                name,
                img,
                category
              )
            )
          `,
        )
        .order("purchase_date", { ascending: false });

      if (error) {
        console.error("Błąd pobierania danych:", error);
        toast.error("Nie udało się załadować historii zakupów.");
        throw error;
      }

      return data || [];
    },
    staleTime: 1000 * 60 * 5,
  });

  return { orders, loading };
}
