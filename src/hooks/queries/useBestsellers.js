import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";

export function useBestsellers(isAuthenticated = true) {
  return useQuery({
    queryKey: ["bestsellers"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_bestsellers");

      if (error)
        throw new Error(`Błąd pobierania bestsellerów: ${error.message}`);
      return data || [];
    },
    enabled: isAuthenticated,
  });
}
