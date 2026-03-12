import { supabase } from "../lib/supabase";

export function getImgUrl(fileName) {
  if (!fileName) return "";
  return supabase.storage.from("images").getPublicUrl(fileName).data.publicUrl;
}

export const getInvoiceUrl = (path) => {
  if (!path) return null;
  return supabase.storage.from("invoices").getPublicUrl(path).data.publicUrl;
};

export function generateSafeFileName(originalName, prefix = "file") {
  const fileExt = originalName.split(".").pop();
  const uniqueId = crypto.randomUUID();
  return `${prefix}_${uniqueId}.${fileExt}`;
}

export const getLabelUrl = (path) => {
  if (!path) return null;
  return supabase.storage.from("shippingLabels").getPublicUrl(path).data
    .publicUrl;
};

export const getCustomizationUrl = (path) => {
  if (!path) return null;
  return supabase.storage.from("customizations").getPublicUrl(path).data
    .publicUrl;
};

export async function uploadFile(file, filePath, bucketName) {
  if (!file) {
    console.warn("Nie wybrano pliku ❗️");
    return { data: null, error: new Error("Nie wybrano pliku") };
  }

  const { data, error } = await supabase.storage
    .from(bucketName)
    .upload(filePath, file);

  if (error) {
    console.error(`🧨 Błąd wysyłania do ${bucketName}: ${error.message}`);
  } else {
    console.log(`Wysłano plik do ${bucketName} ✅`);
  }

  return { data, error };
}
