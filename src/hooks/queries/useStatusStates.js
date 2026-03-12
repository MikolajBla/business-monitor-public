import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";

export function useStatusStates(isAuthenticated = true) {
  return useQuery({
    queryKey: ["statusStates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("status_states")
        .select("id, name")
        .order("id", { ascending: true });

      if (error) throw new Error(`Błąd pobierania statusów: ${error.message}`);
      return data || [];
    },
    enabled: isAuthenticated,
    staleTime: 1000 * 60 * 60 * 24,
  });
}
