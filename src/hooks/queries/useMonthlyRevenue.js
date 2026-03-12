import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";

export function useMonthlyRevenue(isAuthenticated = true) {
  return useQuery({
    queryKey: ["monthlyRevenue"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_financial_stats");

      if (error)
        throw new Error(
          `Błąd pobierania statystyk finansowych: ${error.message}`,
        );
      return data || [];
    },
    enabled: isAuthenticated,
  });
}
