import { supabase } from "../lib/supabase";

export const dashboardService = {
  async getFinancialStats(ignoredCategories = []) {
    const { data, error } = await supabase.rpc("get_financial_stats", {
      p_ignored_categories: ignoredCategories,
    });

    if (error) throw new Error(`Błąd pobierania statystyk: ${error.message}`);

    return data;
  },
};
