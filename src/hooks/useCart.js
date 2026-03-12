import { useState, useEffect } from "react";

export function useCart(storageKey = "app_cart", initialItems = []) {
  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem(storageKey);
      return savedCart ? JSON.parse(savedCart) : initialItems;
    } catch (error) {
      console.error("Błąd odczytu koszyka", error);
      return initialItems;
    }
  });

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(cart));
  }, [cart, storageKey]);

  const addItem = (product, defaultFields = {}) => {
    setCart((prev) => {
      if (!defaultFields.is_customizable) {
        const existing = prev.find(
          (item) => item.productId === product.id && !item.is_customizable,
        );
        if (existing) {
          return prev.map((item) =>
            item.cartItemId === existing.cartItemId
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          );
        }
      }

      return [
        ...prev,
        {
          cartItemId: crypto.randomUUID(),
          productId: product.id,
          name: product.name,
          image: product.img,
          quantity: 1,
          price: product.price || 0,
          ...defaultFields,
        },
      ];
    });
  };

  const removeItem = (cartItemId) => {
    setCart((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  };

  const updateItem = (cartItemId, key, value) => {
    setCart((prev) =>
      prev.map((item) =>
        item.cartItemId === cartItemId ? { ...item, [key]: value } : item,
      ),
    );
  };

  const clearCart = () => setCart([]);

  return { cart, addItem, removeItem, updateItem, clearCart, setCart };
}
