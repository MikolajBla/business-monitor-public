import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";

export function usePlatforms() {
  const { data: platformOptions = [], isLoading: isLoadingPlatforms } =
    useQuery({
      queryKey: ["platforms"],
      queryFn: async () => {
        const { data, error } = await supabase
          .from("sales_platforms")
          .select("*")
          .order("id", { ascending: true });

        if (error) {
          toast.error("Nie udało się pobrać listy platform.");
          throw error;
        }
        return data;
      },

      staleTime: 1000 * 60 * 60 * 24,
    });

  return { platformOptions, isLoadingPlatforms };
}
