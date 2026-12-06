import { createContext, useContext, useState, useEffect, useMemo } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem('foodrescue_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderType, setOrderType] = useState('pickup');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryPartner, setDeliveryPartner] = useState('auto'); // 'auto' | 'rapido' | 'uber'

  // Persist cart
  useEffect(() => {
    try {
      localStorage.setItem('foodrescue_cart', JSON.stringify(items));
    } catch (e) {
      console.warn('Failed to save cart to localStorage', e);
    }
  }, [items]);

  function addToCart(bag, quantity = 1, preferredOrderType = 'pickup', address = '', preferredPartner = 'auto') {
    if (!bag) return;
    setItems(prev => {
      const existingIndex = prev.findIndex(item => item.bag.id === bag.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = Math.min(
          bag.quantity_remaining || 10,
          updated[existingIndex].quantity + quantity
        );
        updated[existingIndex] = {
          ...updated[existingIndex],
          bag: { ...updated[existingIndex].bag, ...bag },
          quantity: newQty,
        };
        return updated;
      }
      return [...prev, {
        bag,
        quantity: Math.min(bag.quantity_remaining || 10, quantity),
      }];
    });

    if (preferredOrderType) setOrderType(preferredOrderType);
    if (address) setDeliveryAddress(address);
    if (preferredPartner) setDeliveryPartner(preferredPartner);
    setIsCartOpen(true);
  }

  function updateQuantity(bagId, quantity) {
    if (quantity <= 0) {
      removeFromCart(bagId);
      return;
    }
    setItems(prev =>
      prev.map(item => {
        if (item.bag.id === bagId) {
          const max = item.bag.quantity_remaining || 10;
          return { ...item, quantity: Math.min(max, quantity) };
        }
        return item;
      })
    );
  }

  function removeFromCart(bagId) {
    setItems(prev => prev.filter(item => item.bag.id !== bagId));
  }

  function clearCart() {
    setItems([]);
  }

  const cartCount = useMemo(() => {
    return items.reduce((sum, item) => sum + item.quantity, 0);
  }, [items]);

  const subtotal = useMemo(() => {
    return items.reduce((sum, item) => sum + (item.bag.discounted_price * item.quantity), 0);
  }, [items]);

  const originalTotal = useMemo(() => {
    return items.reduce((sum, item) => sum + (item.bag.original_price * item.quantity), 0);
  }, [items]);

  const totalSavings = useMemo(() => {
    return Math.max(0, originalTotal - subtotal);
  }, [originalTotal, subtotal]);

  // If any item requires delivery fee, compute delivery
  const deliveryFee = useMemo(() => {
    if (orderType !== 'delivery' || items.length === 0) return 0;
    // max delivery fee among restaurants in cart
    return Math.max(...items.map(i => i.bag.delivery_fee || 30));
  }, [items, orderType]);

  const grandTotal = subtotal + deliveryFee;

  // Environmental impact of cart items
  const foodWeightRescued = (cartCount * 0.8).toFixed(1);
  const co2Avoided = (cartCount * 2.0).toFixed(1);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        subtotal,
        originalTotal,
        totalSavings,
        deliveryFee,
        grandTotal,
        orderType,
        setOrderType,
        deliveryAddress,
        setDeliveryAddress,
        deliveryPartner,
        setDeliveryPartner,
        isCartOpen,
        setIsCartOpen,
        foodWeightRescued,
        co2Avoided
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
