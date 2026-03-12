import { supabase } from "../lib/supabase";
import { uploadFile, generateSafeFileName } from "../utils/storage";

export const orderSubmissionService = {
  async submitNewOrder(payload) {
    const {
      platform,
      country,
      city,
      carrier,
      label,
      date,
      platformFees,
      realShipmentCostPln,
      shipmentCost,
      isEuroPlatform,
      euroToPln,
      totalValue,
      cart,
    } = payload;

    let safeLabelName = null;
    if (label && carrier?.sendingLabel) {
      safeLabelName = generateSafeFileName(label.name, "label");
    }

    const calculatedPlatformFees =
      platform?.fee === true
        ? isEuroPlatform
          ? (Number(platformFees) * euroToPln).toFixed(2)
          : platformFees
        : 0;

    const calculatedShippingCost =
      platform.shipping_cost === true ? realShipmentCostPln : 0;

    const calculatedShippingIncome =
      platform.shipping_cost === true
        ? (Number(shipmentCost) * (isEuroPlatform ? euroToPln : 1)).toFixed(2)
        : 0;

    const calculatedTotalValue = (
      (totalValue + Number(shipmentCost)) *
      (isEuroPlatform ? euroToPln : 1)
    ).toFixed(2);

    const { data: newOrder, error: orderError } = await supabase
      .from("orders")
      .insert({
        platform: platform.id,
        country: country,
        city: city,
        status_id: 1,
        date: date,
        shipping_label: carrier.sendingLabel ? safeLabelName : label,
        shipping_company: carrier ? carrier.id : null,
        platform_fees: calculatedPlatformFees,
        shipping_cost: calculatedShippingCost,
        shipping_income: calculatedShippingIncome,
        value: calculatedTotalValue,
      })
      .select("id")
      .single();

    if (orderError) throw orderError;

    if (label && carrier?.sendingLabel && safeLabelName) {
      const { error: uploadError } = await uploadFile(
        label,
        safeLabelName,
        "shippingLabels",
      );
      if (uploadError) throw uploadError;
    }

    const items = await Promise.all(
      cart.map(async (prod) => {
        let fileUrl = null;

        if (prod.is_customizable && prod.customizationFile) {
          const fileName = `${newOrder.id}-${prod.productId}-${prod.customizationFile.name}`;
          const filePath = `customizations/${fileName}`;

          const { error: uploadError } = await uploadFile(
            prod.customizationFile,
            filePath,
            "customizations",
          );
          if (!uploadError) fileUrl = filePath;
          else console.error("Błąd uploadu personalizacji:", uploadError);
        }

        return {
          order_id: newOrder.id,
          product_id: prod.productId,
          price: isEuroPlatform
            ? (Number(prod.price) * euroToPln).toFixed(2)
            : prod.price,
          quantity: prod.quantity,
          customization_text: prod.customizationText || null,
          customization_file: fileUrl,
        };
      }),
    );

    const { error: itemsError } = await supabase
      .from("order_item")
      .insert(items);

    if (itemsError) throw itemsError;

    return newOrder;
  },
};
