import { useState } from "react";
import { Loader2 } from "lucide-react";

import BetterSelect from "../components/BetterSelect";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { toast } from "sonner";
import { ProductSelector } from "../components/ProductSelector";

import { CartItem } from "../components/CartItem";
import { OrderSummary } from "../components/OrderSummary";

import { getImgUrl } from "../utils/storage";

import { useCart } from "../hooks/useCart";
import { useExchangeRates } from "../hooks/useExchangeRates";
import { useCarriers } from "../hooks/useCarriers";
import { usePlatforms } from "../hooks/usePlatforms";
import { useProducts } from "../hooks/queries/useProducts";
import { useSubmitOrder } from "../hooks/mutations/useSubmitOrder";

function AddOrderPage() {
  const { data: products = [] } = useProducts();
  const { mutate: submitOrder, isPending: isSubmitting } = useSubmitOrder();
  const { cart, addItem, removeItem, updateItem, clearCart } =
    useCart("order_cart");
  const { euroToPln, plnToEur } = useExchangeRates();
  const { carrierOptions } = useCarriers();
  const { platformOptions } = usePlatforms();

  const [platform, setPlatform] = useState(null);
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [carrier, setCarrier] = useState(null);
  const [label, setLabel] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);

  const [shipmentCost, setShipmentCost] = useState(null);
  const [realShipmentCostPln, setRealShipmentCostPln] = useState(null);
  const [platformFees, setPlatformFees] = useState(null);

  const isEuroPlatform = platform?.currency === "EUR";

  const totalValue = cart.reduce(
    (sum, item) => sum + item.quantity * item.price,
    0,
  );
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!platform || !country || !city || !carrier || cart.length === 0) {
      toast.error("Wypełnij wszystkie wymagane pola i dodaj produkty");
      return;
    }

    submitOrder(
      {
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
      },
      {
        onSuccess: () => {
          setPlatform(null);
          setCountry("");
          setCity("");
          setCarrier(null);
          setLabel("");
          clearCart();
          setPlatformFees("");
          setRealShipmentCostPln("");
          setShipmentCost("");
        },
      },
    );
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] ">
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <ProductSelector
              products={products}
              onAddProduct={(p) =>
                addItem(p, {
                  is_customizable: p.is_customizable,
                  customizationText: "",
                  customizationFile: null,
                })
              }
              getImgUrl={getImgUrl}
            />
          </div>

          <div className="lg:col-span-1 ">
            <div className="bg-white rounded-lg border border-[#E0E0E0] p-6 sticky top-8 shadow-sm ">
              <h2 className="text-[#212529] mb-4 text-xl font-semibold">
                Koszyk Zamówienia
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Platforma *</Label>
                  <BetterSelect
                    options={platformOptions}
                    value={platform}
                    onChange={setPlatform}
                    placeholder="Wybierz platformę"
                  />
                </div>

                {platform?.shipping_cost === true ? (
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Kwota na wysyłkę</Label>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder={`0.00 ${platform?.currency}`}
                        value={shipmentCost}
                        onChange={(e) => setShipmentCost(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Cena etykiety</Label>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="0.00 PLN"
                        value={realShipmentCostPln}
                        onChange={(e) => setRealShipmentCostPln(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Prowizja</Label>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder={`0.00 ${platform?.currency}`}
                        value={platformFees}
                        onChange={(e) => setPlatformFees(e.target.value)}
                      />
                    </div>
                  </div>
                ) : (
                  ""
                )}

                <div className="space-y-2">
                  <Label>Kraj *</Label>
                  <Input
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="np. Polska"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Miasto *</Label>
                  <Input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="np. Warszawa"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Przewoźnik *</Label>
                  <BetterSelect
                    options={carrierOptions}
                    value={carrier}
                    onChange={setCarrier}
                    placeholder="Wybierz przewoźnika"
                  />
                </div>

                {carrier && (
                  <div className="space-y-2">
                    <Label>
                      {carrier.sendingLabel
                        ? "Etykieta (Plik PDF)"
                        : "Kod nadania (Tekst)"}
                    </Label>
                    {carrier.sendingLabel ? (
                      <Input
                        type="file"
                        accept=".pdf"
                        onChange={(e) =>
                          setLabel(e.target.files ? e.target.files[0] : null)
                        }
                      />
                    ) : (
                      <Input
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                        placeholder="np. 123456789PL"
                      />
                    )}
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Data *</Label>
                  <Input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>

                <div className="border-t border-[#E0E0E0] pt-4">
                  <h3 className="text-[#212529] mb-3 font-semibold">
                    Produkty w koszyku
                  </h3>

                  {cart.length === 0 ? (
                    <div className="text-[#6C757D] text-center py-8">
                      Dodaj produkty do koszyka
                    </div>
                  ) : (
                    <div className="space-y-3 mb-4 overflow-y-auto">
                      {cart.map((item) => (
                        <CartItem
                          key={item.cartItemId}
                          item={item}
                          updateItem={updateItem}
                          removeItem={removeItem}
                          getImgUrl={getImgUrl}
                        />
                      ))}
                    </div>
                  )}

                  <div className="pt-3 border-t border-[#E0E0E0]">
                    <OrderSummary
                      platform={platform}
                      totalValue={totalValue}
                      shipmentCost={shipmentCost}
                      platformFees={platformFees}
                      realShipmentCostPln={realShipmentCostPln}
                      isEuroPlatform={isEuroPlatform}
                      plnToEur={plnToEur}
                      euroToPln={euroToPln}
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full text-lg py-6"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Dodawanie...
                      </>
                    ) : (
                      "Dodaj Zamówienie"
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

export default AddOrderPage;
