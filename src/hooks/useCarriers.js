import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "../lib/supabase";

export function useCarriers() {
  const { data: carrierOptions = [], isLoading: isLoadingCarriers } = useQuery({
    queryKey: ["carriers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shipping_companies")
        .select("*");

      if (error) {
        toast.error("Nie udało się pobrać listy przewoźników.");
        throw error;
      }
      return data;
    },

    select: (data) =>
      data.map((c) => ({
        id: c.id,
        name: c.name,
        img: c.img,
        sendingLabel: c.sendingLabel,
      })),
    staleTime: 1000 * 60 * 60 * 24,
  });

  return { carrierOptions, isLoadingCarriers };
}
