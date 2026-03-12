import React, { useState, useMemo } from "react";
import { Upload, Check, PlusCircle, ChevronsUpDown } from "lucide-react";
import { toast } from "sonner";

import { productService } from "../services/productService";

import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Switch } from "../components/ui/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "../components/ui/command";

import { useProducts } from "../hooks/queries/useProducts";

export function AddProductPage() {
  const { data: products = [] } = useProducts();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [theme, setTheme] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [isForSale, setIsForSale] = useState(true);
  const [isCustomizable, setIsCustomizable] = useState(false);

  const [themeOpen, setThemeOpen] = useState(false);
  const [themeSearchValue, setThemeSearchValue] = useState("");

  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categorySearchValue, setCategorySearchValue] = useState("");

  const existingCategories = useMemo(() => {
    const cats = products.map((p) => p.category).filter(Boolean);

    return [...new Set([...cats])].sort();
  }, [products]);

  const filteredCategories = existingCategories.filter((c) =>
    c.toLowerCase().includes(categorySearchValue.toLowerCase()),
  );

  const showCreateCategory =
    categorySearchValue.length > 0 &&
    !existingCategories.some(
      (c) => c.toLowerCase() === categorySearchValue.toLowerCase(),
    );
  const existingThemes = useMemo(() => {
    const themes = products.map((p) => p.theme).filter(Boolean);
    return [...new Set(themes)].sort();
  }, [products]);

  const filteredThemes = existingThemes.filter((t) =>
    t.toLowerCase().includes(themeSearchValue.toLowerCase()),
  );

  const showCreateTheme =
    themeSearchValue.length > 0 &&
    !existingThemes.some(
      (t) => t.toLowerCase() === themeSearchValue.toLowerCase(),
    );

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name || !category || !theme) {
      toast.error("Wypełnij wszystkie wymagane pola (Nazwa, Kategoria, Motyw)");
      return;
    }
    if (!imageFile) {
      toast.error("Musisz dodać zdjęcie produktu");
      return;
    }

    try {
      await productService.createProduct({
        name,
        description,
        category,
        theme,
        isForSale,
        isCustomizable,
        imageFile,
      });

      toast.success(`Dodano produkt: ${name}`);

      setName("");
      setDescription("");
      setCategory("");
      setTheme("");
      setImageFile(null);
      setImagePreview("");
      setIsForSale(true);
      setCategorySearchValue("");
      setThemeSearchValue("");
    } catch (error) {
      console.error("Błąd:", error);
      toast.error(`Błąd: ${error.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="max-w-3xl mx-auto px-6 py-8">
        <h1 className="text-[#212529] text-2xl font-semibold mb-8">
          Dodaj Nowy Produkt
        </h1>

        <div className="bg-white rounded-lg border border-[#E0E0E0] p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label>Nazwa Produktu *</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="np. Marshall Amp Keychain"
              />
            </div>

            <div className="space-y-2">
              <Label>Opis</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Opisz swój produkt..."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label>Zdjęcie Produktu *</Label>
              <div
                onDrop={handleDrop}
                onDragOver={(e) => e.preventDefault()}
                className="border-2 border-dashed border-[#E0E0E0] rounded-lg p-8 text-center hover:border-[#007BFF] transition-colors cursor-pointer"
                onClick={() =>
                  document.getElementById("file-upload-product")?.click()
                }
              >
                <input
                  id="file-upload-product"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  className="hidden"
                />
                <Upload className="w-8 h-8 text-[#6C757D] mx-auto mb-2" />
                <div className="text-[#212529] font-medium">
                  Kliknij lub przeciągnij zdjęcie
                </div>
              </div>
              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Preview"
                  className="mt-3 w-24 h-24 object-cover rounded-lg border"
                />
              )}
            </div>

            <div className="space-y-2">
              <Label>Kategoria *</Label>
              <Popover open={categoryOpen} onOpenChange={setCategoryOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    className="w-full justify-between"
                  >
                    {category || (
                      <span className="text-[#6C757D]">
                        Wybierz kategorię...
                      </span>
                    )}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[var(--radix-popover-trigger-width)] p-0"
                  align="start"
                >
                  <Command>
                    <CommandInput
                      placeholder="Szukaj kategorii..."
                      value={categorySearchValue}
                      onValueChange={setCategorySearchValue}
                    />
                    <CommandList>
                      <CommandEmpty>Nie znaleziono kategorii.</CommandEmpty>
                      <CommandGroup>
                        {showCreateCategory && (
                          <CommandItem
                            value={categorySearchValue}
                            onSelect={(val) => {
                              setCategory(val);
                              setCategoryOpen(false);
                              toast.info(`Wybrano nową kategorię: ${val}`);
                            }}
                          >
                            <PlusCircle className="mr-2 h-4 w-4 text-[#007BFF]" />
                            <span className="text-[#007BFF]">
                              Dodaj nową: "{categorySearchValue}"
                            </span>
                          </CommandItem>
                        )}
                        {filteredCategories.map((c) => (
                          <CommandItem
                            key={c}
                            value={c}
                            onSelect={(val) => {
                              setCategory(val);
                              setCategoryOpen(false);
                            }}
                          >
                            <Check
                              className={
                                category === c
                                  ? "mr-2 h-4 w-4 opacity-100"
                                  : "mr-2 h-4 w-4 opacity-0"
                              }
                            />
                            {c}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Motyw *</Label>
              <Popover open={themeOpen} onOpenChange={setThemeOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    className="w-full justify-between"
                  >
                    {theme || (
                      <span className="text-[#6C757D]">Wybierz motyw...</span>
                    )}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[var(--radix-popover-trigger-width)] p-0"
                  align="start"
                >
                  <Command>
                    <CommandInput
                      placeholder="Szukaj motywu..."
                      value={themeSearchValue}
                      onValueChange={setThemeSearchValue}
                    />
                    <CommandList>
                      <CommandEmpty>Nie znaleziono motywu.</CommandEmpty>
                      <CommandGroup>
                        {showCreateTheme && (
                          <CommandItem
                            value={themeSearchValue}
                            onSelect={(val) => {
                              setTheme(val);
                              setThemeOpen(false);
                              toast.info(`Wybrano nowy motyw: ${val}`);
                            }}
                          >
                            <PlusCircle className="mr-2 h-4 w-4 text-[#007BFF]" />
                            <span className="text-[#007BFF]">
                              Dodaj nowy: "{themeSearchValue}"
                            </span>
                          </CommandItem>
                        )}
                        {filteredThemes.map((t) => (
                          <CommandItem
                            key={t}
                            value={t}
                            onSelect={(val) => {
                              setTheme(val);
                              setThemeOpen(false);
                            }}
                          >
                            <Check
                              className={
                                theme === t
                                  ? "mr-2 h-4 w-4 opacity-100"
                                  : "mr-2 h-4 w-4 opacity-0"
                              }
                            />
                            {t}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* Switch */}
            <div className="flex items-center space-x-2 pt-2">
              <Switch
                id="is_for_sale"
                checked={isForSale}
                onCheckedChange={setIsForSale}
              />
              <Label htmlFor="is_for_sale" className="cursor-pointer">
                Produkt na sprzedaż
              </Label>
            </div>
            <div className="flex items-center space-x-2 pt-2">
              <Switch
                id="is_customizable"
                checked={isCustomizable}
                onCheckedChange={setIsCustomizable}
              />
              <Label htmlFor="is_customizable" className="cursor-pointer">
                Personalizacja
              </Label>
            </div>

            <Button type="submit" className="w-full text-lg py-6">
              Dodaj Produkt
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default AddProductPage;
