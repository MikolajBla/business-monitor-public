import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";

export function useRealtimeUpdates(isAuthenticated) {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) return;

    const channel = supabase.channel("business-monitor-realtime");

    channel
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => {
          queryClient.invalidateQueries({ queryKey: ["orders"] });
          queryClient.invalidateQueries({ queryKey: ["dashboardKpis"] });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_item" },
        () => {
          queryClient.invalidateQueries({ queryKey: ["orders"] });
          queryClient.invalidateQueries({ queryKey: ["bestsellers"] });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "products" },
        () => {
          queryClient.invalidateQueries({ queryKey: ["products"] });
        },
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "purchase_orders" },
        () => {
          queryClient.invalidateQueries({ queryKey: ["purchaseHistory"] });
          queryClient.invalidateQueries({ queryKey: ["monthlyRevenue"] });
          queryClient.invalidateQueries({ queryKey: ["totalProfit"] });
        },
      )
      .subscribe((status, err) => {
        if (err) {
        }
        if (status === "SUBSCRIBED") {
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, queryClient]);
}
