import { supabase } from "../lib/supabase";
import { uploadFile, generateSafeFileName } from "../utils/storage";

export const productService = {
  async createProduct({
    name,
    description,
    category,
    theme,
    isForSale,
    isCustomizable,
    imageFile,
  }) {
    const safeImageName = generateSafeFileName(imageFile.name, "prod");
    const { error: uploadError } = await uploadFile(
      imageFile,
      safeImageName,
      "images",
    );

    if (uploadError)
      throw new Error(`Błąd wgrywania zdjęcia: ${uploadError.message}`);

    const { data, error: insertError } = await supabase
      .from("products")
      .insert({
        name,
        description,
        category,
        theme,
        is_for_sale: isForSale,
        is_customizable: isCustomizable,
        img: safeImageName,
      })
      .select()
      .single();

    if (insertError)
      throw new Error(`Błąd zapisu produktu: ${insertError.message}`);

    return data;
  },
};
