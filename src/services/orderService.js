import { supabase } from "../lib/supabase";

export const orderService = {
  async updateOrderStatus(orderId, newStatusName) {
    const { data: statusData, error: statusError } = await supabase
      .from("status_states")
      .select("id")
      .eq("name", newStatusName)
      .single();

    if (statusError) {
      throw new Error(`Nie znaleziono statusu: ${newStatusName}`);
    }

    const newStatusId = statusData.id;

    const { error: updateError } = await supabase
      .from("orders")
      .update({ status_id: newStatusId })
      .eq("id", orderId);

    if (updateError) throw updateError;

    return true;
  },
};
