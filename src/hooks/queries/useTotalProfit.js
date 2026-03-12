import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";

export function useTotalProfit(isAuthenticated = true) {
  return useQuery({
    queryKey: ["totalProfit"],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("get_total_lifetime_profit")
        .single();

      if (error)
        throw new Error(`Błąd pobierania całkowitego zysku: ${error.message}`);
      return data || 0;
    },
    enabled: isAuthenticated,
  });
}
