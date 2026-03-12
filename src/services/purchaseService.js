import { supabase } from "../lib/supabase";

export const purchaseService = {
  async createPurchase({
    date,
    platform,
    supplier,
    totalValue,
    invoiceFile,
    purchaseCart,
  }) {
    let invoicePath = null;

    if (invoiceFile) {
      const fileExt = invoiceFile.name.split(".").pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("invoices")
        .upload(fileName, invoiceFile);

      if (uploadError)
        throw new Error(`Błąd wgrywania faktury: ${uploadError.message}`);
      invoicePath = uploadData.path;
    }

    const { data: orderData, error: orderError } = await supabase
      .from("purchase_orders")
      .insert([
        {
          purchase_date: date,
          platform: platform,
          supplier: supplier || null,
          total_value: totalValue,
          invoice_path: invoicePath,
        },
      ])
      .select()
      .single();

    if (orderError)
      throw new Error(`Błąd tworzenia nagłówka: ${orderError.message}`);

    const itemsToInsert = purchaseCart.map((item) => ({
      purchase_id: orderData.id,
      product_id: item.productId,
      quantity: item.quantity,
      price_per_unit: item.price,
    }));

    const { error: itemsError } = await supabase
      .from("purchase_items")
      .insert(itemsToInsert);

    if (itemsError)
      throw new Error(`Błąd dodawania produktów: ${itemsError.message}`);

    return orderData;
  },
};
