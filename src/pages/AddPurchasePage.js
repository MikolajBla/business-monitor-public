import React, { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { useQueryClient } from "@tanstack/react-query";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { ProductSelector } from "../components/ProductSelector";
import { useCart } from "../hooks/useCart";
import { useProducts } from "../hooks/queries/useProducts";

import { getImgUrl } from "../utils/storage";

import { CartItem } from "../components/CartItem";
import { PurchaseSummary } from "../components/PurchaseSummary";

import { purchaseService } from "../services/purchaseService";

export function AddPurchasePage() {
  const { data: products = [] } = useProducts();
  const {
    cart: purchaseCart,
    addItem,
    removeItem,
    updateItem,
    clearCart,
  } = useCart("purchase_cart");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [platform, setPlatform] = useState("Zakup zewnętrzny");
  const [supplier, setSupplier] = useState("");
  const [invoiceFile, setInvoiceFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  const totalValue = purchaseCart.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0,
  );
  const totalItems = purchaseCart.reduce(
    (sum, item) => +sum + +item.quantity,
    0,
  );

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (purchaseCart.length === 0) {
      toast.error("Dodaj produkty do dostawy");
      return;
    }

    try {
      setUploading(true);

      const newOrder = await purchaseService.createPurchase({
        date,
        platform,
        supplier,
        totalValue,
        invoiceFile,
        purchaseCart,
      });

      toast.success(`Dostawa zarejestrowana poprawnie! ID: #${newOrder.id}`);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardKpis"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });

      clearCart();
      setSupplier("");
      setInvoiceFile(null);
      setDate(new Date().toISOString().split("T")[0]);
      e.target.reset();
    } catch (error) {
      console.error("Błąd zapisu:", error);
      toast.error(`Błąd: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <ProductSelector
              products={products}
              onAddProduct={(p) => addItem(p)}
              getImgUrl={getImgUrl}
              showNonSale={true}
            />
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-[#E0E0E0] p-6 sticky top-8 shadow-sm">
              <h2 className="text-[#212529] mb-4 text-xl font-semibold">
                Szczegóły Dostawy
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Data zakupu *</Label>
                  <Input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Platforma / Typ *</Label>
                  <select
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    className="w-full h-10 px-3 rounded-md border border-[#E0E0E0] bg-white text-sm"
                  >
                    <option value="Zakup zewnętrzny">
                      Zakup zewnętrzny (np. Allegro, Sklep)
                    </option>
                    <option value="Produkcja Własna">
                      Produkcja Własna (Wydruki 3D)
                    </option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label>Dostawca (opcjonalnie)</Label>
                  <Input
                    placeholder="np. Allegro, Amazon, Nazwa Firmy"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Faktura / Dokument (PDF/JPG)</Label>
                  <Input
                    type="file"
                    onChange={(e) => setInvoiceFile(e.target.files[0])}
                    className="cursor-pointer"
                    accept=".pdf,.jpg,.jpeg,.png"
                  />
                </div>

                <div className="border-t border-[#E0E0E0] pt-4">
                  <h3 className="text-[#212529] mb-3 font-semibold">
                    Produkty w dostawie
                  </h3>

                  {purchaseCart.length === 0 ? (
                    <div className="text-[#6C757D] text-center py-8">
                      Dodaj produkty do dostawy
                    </div>
                  ) : (
                    <div className="space-y-3 mb-4">
                      {purchaseCart.map((item) => (
                        <CartItem
                          key={item.productId}
                          item={item}
                          updateItem={updateItem}
                          removeItem={removeItem}
                          getImgUrl={getImgUrl}
                        />
                      ))}
                    </div>
                  )}

                  <PurchaseSummary
                    totalItems={totalItems}
                    totalValue={totalValue}
                  />

                  <Button
                    type="submit"
                    className="w-full text-lg py-6"
                    disabled={uploading}
                  >
                    {uploading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Rejestrowanie...
                      </>
                    ) : (
                      "Zarejestruj Dostawę"
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AddPurchasePage;
