import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";

export function useOrders(isAuthenticated = true) {
  return useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("get_orders_with_items")
        .select("*")
        .order("date", { ascending: false });

      if (error) throw new Error(`Błąd pobierania zamówień: ${error.message}`);
      return data || [];
    },
    enabled: isAuthenticated,
  });
}
