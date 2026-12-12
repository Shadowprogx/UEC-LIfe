import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Camera,
  CheckCircle2,
  Minus,
  Phone,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {
  CAFETERIA_MENU,
  CafeteriaCategory,
  MenuItem,
} from '../data/campusData';
import { useTheme } from '../context/ThemeContext';

interface CafeteriaViewProps {
  studentId: string;
  defaultPhone?: string;
  menuItems?: MenuItem[];
  onBack: () => void;
}

type CafeteriaStep = 'menu' | 'cart' | 'checkout' | 'confirmed';

interface PlacedOrder {
  orderNumber: string;
  items: { item: MenuItem; qty: number }[];
  total: number;
  universityId: string;
  phoneNumber: string;
  idCardPhoto: string;
  idCardFileName: string;
  note: string;
}

const CATEGORIES: CafeteriaCategory[] = [
  'All',
  'Hot Meals',
  'Sandwiches',
  'Beverages',
  'Snacks',
];

export function CafeteriaView({
  studentId,
  defaultPhone = '',
  menuItems = CAFETERIA_MENU,
  onBack,
}: CafeteriaViewProps) {
  const { isDark } = useTheme();
  const [step, setStep] = useState<CafeteriaStep>('menu');
  const [selectedCategory, setSelectedCategory] = useState<CafeteriaCategory>('All');
  const [cart, setCart] = useState<Record<string, number>>({
    'caf-3': 1,
    'caf-7': 1,
  });
  const [checkoutId, setCheckoutId] = useState<string>(studentId || '26100477');
  const [checkoutPhone, setCheckoutPhone] = useState<string>(defaultPhone);
  const [idCardPhoto, setIdCardPhoto] = useState<string | null>(null);
  const [idCardFileName, setIdCardFileName] = useState<string>('');
  const [pickupNote, setPickupNote] = useState('');
  const [idError, setIdError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredMenu = useMemo(() => {
    if (selectedCategory === 'All') return menuItems;
    return menuItems.filter((item) => item.category === selectedCategory);
  }, [menuItems, selectedCategory]);

  const cartEntries = useMemo(() => {
    return menuItems
      .map((item) => ({
        item,
        qty: cart[item.id] ?? 0,
      }))
      .filter((entry) => entry.qty > 0);
  }, [menuItems, cart]);

  const totalCount = useMemo(
    () => cartEntries.reduce((acc, entry) => acc + entry.qty, 0),
    [cartEntries]
  );

  const totalPrice = useMemo(
    () => cartEntries.reduce((acc, entry) => acc + entry.item.price * entry.qty, 0),
    [cartEntries]
  );

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => {
      const nextQty = Math.max(0, (prev[id] ?? 0) + delta);
      const next = { ...prev };
      if (nextQty === 0) {
        delete next[id];
      } else {
        next[id] = nextQty;
      }
      return next;
    });
  };

  const handleIdCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setIdError('Please select a valid image file for your Student ID Card.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setIdCardPhoto(reader.result);
        setIdCardFileName(file.name);
        setIdError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveIdCard = () => {
    setIdCardPhoto(null);
    setIdCardFileName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedId = checkoutId.trim();
    const cleanedPhone = checkoutPhone.trim();
    const phoneDigits = cleanedPhone.replace(/\D/g, '');
    if (cleanedId.length < 3) {
      setIdError('Please enter a valid numeric University ID.');
      return;
    }
    if (phoneDigits.length < 8) {
      setIdError('Please enter a valid phone number.');
      return;
    }
    if (!idCardPhoto) {
      setIdError('Please upload a photo of your Student ID Card.');
      return;
    }

    setIdError(null);
    const randomTicket = `UEC-${Math.floor(400 + Math.random() * 590)}`;
    const newPlaced: PlacedOrder = {
      orderNumber: randomTicket,
      items: cartEntries,
      total: totalPrice,
      universityId: cleanedId,
      phoneNumber: cleanedPhone,
      idCardPhoto,
      idCardFileName,
      note: pickupNote.trim(),
    };
    setPlacedOrder(newPlaced);
    setCart({});
    setPickupNote('');
    setIdCardPhoto(null);
    setIdCardFileName('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setStep('confirmed');
  };

  const handleHeaderBack = () => {
    if (step === 'checkout') {
      setStep('cart');
      return;
    }
    if (step === 'cart' || step === 'confirmed') {
      setStep('menu');
      return;
    }
    onBack();
  };

  const stepTitle = {
    menu: 'Cafeteria',
    cart: 'Your Cart',
    checkout: 'Pickup & Payment',
    confirmed: 'Order Ticket',
  }[step];

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Top Bar */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleHeaderBack}
            aria-label="Go back"
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight">
            {stepTitle}
          </h1>
        </div>
        {step !== 'menu' && (
          <button
            type="button"
            onClick={() => setStep('menu')}
            className="min-h-[40px] px-3 rounded-lg text-[12px] font-sans font-semibold text-[var(--text-accent)] hover:opacity-80 transition-opacity cursor-pointer"
          >
            Menu
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {step === 'menu' && (
          <motion.div
            key="cafeteria-menu"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Cafeteria Counter & Cart Summary Card */}
            <div className="px-5 pb-4">
              <div
                className="rounded-[18px] p-4 flex items-center justify-between gap-3"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div className="min-w-0">
                  <p className="text-[10.5px] font-sans font-semibold tracking-[0.05em] uppercase text-[var(--text-accent-muted)]">
                    MAIN CAFETERIA · COUNTER A
                  </p>
                  <p className="mt-1 text-[13px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                    Pay on Pickup (University ID)
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="min-h-[42px] px-3.5 py-2 rounded-full font-sans font-bold text-[12.5px] flex items-center gap-2 shadow-md hover:brightness-105 active:scale-[0.98] transition-all cursor-pointer tabular-nums shrink-0"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  <ShoppingCart className="w-4 h-4 shrink-0" strokeWidth={2} />
                  <span>
                    Cart ({totalCount}) • {totalPrice.toFixed(0)} EGP
                  </span>
                </button>
              </div>
            </div>

            {/* Category Tabs */}
            <div className="px-5 pb-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
              {CATEGORIES.map((category) => {
                const isActive = category === selectedCategory;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-full text-[12px] font-sans font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer"
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--pill-active-bg)',
                            color: 'var(--pill-active-text)',
                          }
                        : {
                            backgroundColor: 'var(--pill-inactive-bg)',
                            border: '1px solid var(--pill-inactive-border)',
                            color: 'var(--pill-inactive-text)',
                          }
                    }
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {/* Menu List */}
            <div className="px-5 space-y-3.5">
              {filteredMenu.map((item, idx) => {
                const qty = cart[item.id] ?? 0;
                const isAvailable = item.available !== false;
                const useAccent = isDark && idx % 2 === 1;
                return (
                  <div
                    key={item.id}
                    className={`rounded-[18px] p-3.5 flex items-center justify-between gap-3 ${
                      isAvailable ? '' : 'opacity-65'
                    }`}
                    style={{
                      backgroundColor: useAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                      border: useAccent
                        ? '1px solid var(--border-accent-card)'
                        : '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="w-[60px] h-[60px] rounded-[12px] object-cover shrink-0"
                      style={{ border: '1px solid var(--border-color)' }}
                    />

                    <div className="min-w-0 flex-1">
                      <h2 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] leading-snug">
                        {item.name}
                      </h2>
                      <p className="mt-0.5 text-[11.5px] font-sans font-semibold text-[var(--text-accent)] tabular-nums">
                        {item.price.toFixed(0)} EGP • {item.calories} kcal • {item.category}
                        {!isAvailable ? ' • Sold Out' : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        disabled={qty === 0}
                        className="w-[34px] h-[34px] rounded-[10px] flex items-center justify-center disabled:opacity-40 transition-colors cursor-pointer"
                        style={{
                          backgroundColor: 'var(--btn-secondary-bg)',
                          color: 'var(--btn-secondary-text)',
                        }}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>

                      <span className="w-5 text-center text-[13.5px] font-sans font-bold text-[var(--text-primary)] tabular-nums">
                        {qty}
                      </span>

                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => updateQty(item.id, 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="w-[34px] h-[34px] rounded-[10px] flex items-center justify-center disabled:opacity-35 hover:brightness-105 active:scale-95 transition-all cursor-pointer"
                        style={{
                          backgroundColor: 'var(--btn-primary-bg)',
                          color: 'var(--btn-primary-text)',
                        }}
                      >
                        <Plus className="w-3.5 h-3.5" strokeWidth={2.4} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {step === 'cart' && (
          <motion.div
            key="cafeteria-cart"
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="px-5 space-y-4"
          >
            {cartEntries.length === 0 ? (
              <div
                className="rounded-[18px] p-8 text-center space-y-3"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <ShoppingCart className="w-9 h-9 text-[var(--text-accent)] mx-auto" />
                <p className="text-[14.5px] font-sans font-semibold text-[var(--text-primary)]">
                  Your cart is empty
                </p>
                <button
                  type="button"
                  onClick={() => setStep('menu')}
                  className="mt-2 h-[42px] px-5 rounded-[10px] font-sans font-semibold text-[13px] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  Browse Menu
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-3">
                  {cartEntries.map(({ item, qty }, idx) => {
                    const useAccent = isDark && idx % 2 === 1;
                    return (
                      <div
                        key={item.id}
                        className="rounded-[16px] p-3.5 flex items-center justify-between gap-3"
                        style={{
                          backgroundColor: useAccent ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                          border: useAccent
                            ? '1px solid var(--border-accent-card)'
                            : '1px solid var(--border-color)',
                          boxShadow: 'var(--shadow-card)',
                        }}
                      >
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-11 h-11 rounded-[10px] object-cover shrink-0"
                        style={{ border: '1px solid var(--border-color)' }}
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-[13.5px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {item.name}
                        </h3>
                        <p className="text-[11.5px] font-sans text-[var(--text-accent)] tabular-nums">
                          {item.price.toFixed(0)} EGP each • Subtotal {(item.price * qty).toFixed(0)} EGP
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, -1)}
                          aria-label={`Remove one ${item.name}`}
                          className="w-[34px] h-[34px] rounded-[9px] flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: 'var(--btn-secondary-bg)',
                            color: 'var(--btn-secondary-text)',
                          }}
                        >
                          {qty === 1 ? (
                            <Trash2 className="w-4 h-4 text-[var(--status-danger-text)]" />
                          ) : (
                            <Minus className="w-4 h-4" />
                          )}
                        </button>
                        <span className="w-5 text-center text-[13px] font-bold text-[var(--text-primary)] tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, 1)}
                          aria-label={`Add one ${item.name}`}
                          className="w-[34px] h-[34px] rounded-[9px] flex items-center justify-center cursor-pointer"
                          style={{
                            backgroundColor: 'var(--btn-primary-bg)',
                            color: 'var(--btn-primary-text)',
                          }}
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    );
                  })}
                </div>

                {/* Summary Box */}
                <div
                  className="rounded-[18px] p-4 space-y-2.5"
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    boxShadow: 'var(--shadow-card)',
                  }}
                >
                  <div className="flex justify-between text-[12px] text-[var(--text-secondary)]">
                    <span>Pickup Point</span>
                    <span className="font-medium text-[var(--text-primary)]">
                      Main Cafeteria · Counter A
                    </span>
                  </div>
                  <div className="flex justify-between text-[12px] text-[var(--text-secondary)]">
                    <span>Estimated Ready Time</span>
                    <span className="font-medium text-[var(--text-accent)]">~10 mins</span>
                  </div>
                  <div
                    className="pt-2 flex justify-between items-center"
                    style={{ borderTop: '1px solid var(--border-color)' }}
                  >
                    <span className="text-[13.5px] font-semibold text-[var(--text-primary)]">
                      Order Total
                    </span>
                    <span className="text-[17.5px] font-bold text-[var(--text-accent)] tabular-nums">
                      {totalPrice.toFixed(0)} EGP
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full h-[46px] rounded-[12px] font-sans font-bold text-[13.5px] shadow-lg hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
                  style={{
                    backgroundColor: 'var(--btn-primary-bg)',
                    color: 'var(--btn-primary-text)',
                  }}
                >
                  Proceed to Checkout
                </button>
              </>
            )}
          </motion.div>
        )}

        {step === 'checkout' && (
          <motion.form
            key="cafeteria-checkout"
            onSubmit={handleConfirmOrder}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="px-5 space-y-4"
          >
            {/* Single Payment Method: Pay on Pickup with University ID */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-sans font-semibold tracking-[0.06em] uppercase text-[var(--text-accent-muted)]">
                Payment Method
              </p>

              <div
                className="w-full rounded-[16px] p-4 flex items-start gap-3"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  border: '1.5px solid var(--btn-primary-bg)',
                  boxShadow: 'var(--shadow-card)',
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--bg-subcard)',
                    color: 'var(--text-accent)',
                  }}
                >
                  <Banknote className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1 flex items-center">
                  <p className="text-[13.5px] font-sans font-bold text-[var(--text-primary)]">
                    Pay on Pickup (with University ID)
                  </p>
                </div>
              </div>
            </div>

            {/* University ID & Student Card Photo Verification */}
            <div
              className="rounded-[16px] p-4 space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <label
                htmlFor="pickup-university-id"
                className="flex items-center gap-2 text-[12px] font-sans font-semibold text-[var(--text-accent)]"
              >
                <BadgeCheck className="w-4 h-4" />
                <span>University ID for Pickup Verification</span>
              </label>
              <input
                id="pickup-university-id"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={checkoutId}
                onChange={(e) => setCheckoutId(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter University ID (Numbers Only)"
                className="w-full h-[44px] px-3.5 rounded-[10px] text-[13.5px] font-sans tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              />

              {/* Phone Number */}
              <div className="pt-1 space-y-2">
                <label
                  htmlFor="pickup-phone-number"
                  className="flex items-center gap-2 text-[12px] font-sans font-semibold text-[var(--text-accent)]"
                >
                  <Phone className="w-4 h-4" />
                  <span>Phone Number</span>
                </label>
                <input
                  id="pickup-phone-number"
                  type="tel"
                  inputMode="tel"
                  value={checkoutPhone}
                  onChange={(e) => {
                    setCheckoutPhone(e.target.value);
                    setIdError(null);
                  }}
                  placeholder="Enter Phone Number (e.g. 0100 123 4567)"
                  className="w-full h-[44px] px-3.5 rounded-[10px] text-[13.5px] font-sans tabular-nums focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                  style={{
                    backgroundColor: 'var(--bg-input)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              {/* Student ID Card Photo Upload */}
              <div className="pt-1 space-y-2">
                <span className="block text-[11.5px] font-sans font-semibold text-[var(--text-accent)]">
                  Student ID Card Photo
                </span>

                <input
                  ref={fileInputRef}
                  id="student-id-card-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleIdCardChange}
                  className="sr-only"
                />

                {!idCardPhoto ? (
                  <label
                    htmlFor="student-id-card-upload"
                    className="w-full min-h-[100px] rounded-[12px] transition-colors flex flex-col items-center justify-center gap-1.5 px-4 py-4 text-center cursor-pointer"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1.5px dashed var(--pill-inactive-border)',
                    }}
                  >
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-text)',
                      }}
                    >
                      <Camera className="w-4 h-4" />
                    </div>
                    <span className="text-[12.5px] font-sans font-semibold text-[var(--text-primary)]">
                      Upload Student ID Card Photo
                    </span>
                  </label>
                ) : (
                  <div
                    className="rounded-[12px] p-2.5 space-y-2"
                    style={{
                      backgroundColor: 'var(--bg-subcard)',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <div className="relative w-full h-[140px] rounded-[9px] overflow-hidden bg-black/25">
                      <img
                        src={idCardPhoto}
                        alt="Uploaded Student ID Card"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={handleRemoveIdCard}
                        aria-label="Remove Student ID Card photo"
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-[#1D1E44]/85 text-white flex items-center justify-center hover:bg-[#1D1E44] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 px-1">
                      <span className="text-[11.5px] font-sans font-semibold text-[var(--status-text)] truncate">
                        Attached: {idCardFileName}
                      </span>
                      <label
                        htmlFor="student-id-card-upload"
                        className="text-[11.5px] font-sans font-semibold text-[var(--text-accent)] underline underline-offset-2 cursor-pointer shrink-0"
                      >
                        Change
                      </label>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Optional Note */}
            <div
              className="rounded-[16px] p-4 space-y-2"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <label
                htmlFor="cafeteria-note"
                className="block text-[12px] font-sans font-medium text-[var(--text-secondary)]"
              >
                Order Note (Optional)
              </label>
              <input
                id="cafeteria-note"
                type="text"
                value={pickupNote}
                onChange={(e) => setPickupNote(e.target.value)}
                placeholder="e.g., Less ice, sauce on the side"
                className="w-full h-[42px] px-3.5 rounded-[10px] text-[13px] font-sans focus:outline-none focus:ring-2 focus:ring-[var(--btn-primary-bg)]"
                style={{
                  backgroundColor: 'var(--bg-input)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            {idError && (
              <p role="alert" className="text-[12px] font-sans font-semibold text-[var(--status-danger-text)] px-1">
                {idError}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-[46px] rounded-[12px] font-sans font-bold text-[13.5px] shadow-lg hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer tabular-nums"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
              }}
            >
              Confirm Order • {totalPrice.toFixed(0)} EGP
            </button>
          </motion.form>
        )}

        {step === 'confirmed' && placedOrder && (
          <motion.div
            key="cafeteria-confirmed"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="px-5 space-y-4"
          >
            <div
              className="rounded-[20px] p-5 text-center space-y-3"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-tan)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <CheckCircle2 className="w-12 h-12 text-[var(--status-text)] mx-auto" />
              <div>
                <p className="text-[11px] font-sans font-semibold tracking-[0.06em] uppercase text-[var(--text-accent-muted)]">
                  ORDER CONFIRMED
                </p>
                <h2 className="mt-1 text-[22px] font-sans font-bold text-[var(--text-primary)] tabular-nums">
                  #{placedOrder.orderNumber}
                </h2>
              </div>

              <div
                className="rounded-[14px] p-3.5 text-left space-y-2 text-[12px]"
                style={{
                  backgroundColor: 'var(--bg-subcard)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Payment Method</span>
                  <span className="font-semibold text-[var(--text-accent)]">
                    Pay on Pickup (Counter A)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">University ID</span>
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                    {placedOrder.universityId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Phone Number</span>
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                    {placedOrder.phoneNumber}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">ID Card Photo</span>
                  <span className="font-semibold text-[var(--status-text)]">
                    Verified &amp; Attached
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">Total Amount</span>
                  <span className="font-bold text-[var(--text-primary)] tabular-nums">
                    {placedOrder.total.toFixed(0)} EGP
                  </span>
                </div>
                {placedOrder.note && (
                  <div
                    className="pt-1.5 text-[var(--text-secondary)]"
                    style={{ borderTop: '1px solid var(--border-color)' }}
                  >
                    Note: {placedOrder.note}
                  </div>
                )}
              </div>

              <div
                className="rounded-[12px] overflow-hidden bg-black/20"
                style={{ border: '1px solid var(--border-color)' }}
              >
                <img
                  src={placedOrder.idCardPhoto}
                  alt={`Student ID Card for ${placedOrder.universityId}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-[110px] object-cover"
                />
              </div>

              <div className="pt-1 space-y-2 text-left">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-accent-muted)]">
                  Items Ordered
                </p>
                {placedOrder.items.map(({ item, qty }) => (
                  <div
                    key={item.id}
                    className="flex justify-between text-[12.5px] text-[var(--text-primary)] tabular-nums"
                  >
                    <span>
                      {qty}x {item.name}
                    </span>
                    <span>{(item.price * qty).toFixed(0)} EGP</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setStep('menu')}
              className="w-full h-[46px] rounded-[12px] font-sans font-semibold text-[13.5px] cursor-pointer"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-text)',
              }}
            >
              Back to Cafeteria Menu
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
