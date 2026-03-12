import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";

export function useProducts(isAuthenticated = true) {
  return useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("get_all_products_with_stock")
        .select("*");

      if (error) throw new Error(`Błąd pobierania produktów: ${error.message}`);
      return data || [];
    },
    enabled: isAuthenticated,
  });
}
