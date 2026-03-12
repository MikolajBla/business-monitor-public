import { useQuery } from "@tanstack/react-query";
import { supabase } from "../../lib/supabase";

export function useDashboardKpis(isAuthenticated = true) {
  return useQuery({
    queryKey: ["dashboardKpis"],
    queryFn: async () => {
      const { data, error } = await supabase
        .rpc("get_dashboard_kpis_with_trend")
        .single();

      if (error) throw new Error(`Błąd pobierania KPI: ${error.message}`);
      return (
        data || { total_revenue: 0, total_orders: 0, average_order_value: 0 }
      );
    },
    enabled: isAuthenticated,
  });
}
