import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Search, ChevronDown, UtensilsCrossed, Package, Tag,
  ShoppingCart, RefreshCw, Users, ArrowLeft, Plus, Minus, X,
  Printer, CreditCard, Banknote, MoreHorizontal, RotateCcw,
} from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';
import posService from '../../services/pos.service';

/* ──────────── helpers ──────────────────────────────── */
const fmt = (v: any, cur = 'KD') => {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n)) return `0.000 ${cur}`;
  return `${n.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} ${cur}`;
};
const itemName  = (i: any) => i.name ?? i.menu?.name ?? i.product?.name ?? 'Item';
const itemCode = (i: any) => String(
  i.code ?? i.itemCode ?? i.item_code ??
  i.menuCode ?? i.menu_code ?? i.menu?.code ?? i.menu?.menuCode ?? i.menu?.menu_code ??
  i.productCode ?? i.product_code ?? i.product?.code ?? i.product?.productCode ?? i.product?.product_code ??
  i.sku ?? i.SKU ??
  i.id ??
  '',
).trim();
const itemPrice = (i: any) => Number(
  i.sellingUnitPrice ?? i.selling_unit_price ??
  i.sellingPrice ?? i.selling_price ??
  i.pricingModel?.sellingUnitPrice ?? i.pricing?.sellingUnitPrice ?? 0);
const itemIsVeg = (i: any) => (i.foodType ?? i.food_type ?? '').toLowerCase() === 'veg';
const itemImg   = (i: any) => i.image ?? i.imageUrl ?? i.image_url ?? null;
const counterId = (c: any) => String(c?.id ?? c?.counter_id ?? c?.counterId ?? c?.waiter_counter_id ?? c?.waiterCounterId ?? '');
const counterLabel = (c: any) => String(c?.counterNumber ?? c?.counter_number ?? c?.counterCode ?? c?.counter_code ?? c?.code ?? counterId(c) ?? '').trim();
const branchId = (b: any) => String(b?.id ?? b?.branch_id ?? b?.branchId ?? '');
const branchLabel = (b: any) => String(
  b?.name ?? b?.branch_name ?? b?.branchName ?? b?.code ?? b?.branch_code ?? branchId(b) ?? '',
).trim();

const parseCollection = (raw: any, key?: string) => {
  if (Array.isArray(raw)) return raw;
  if (Array.isArray(raw?.data)) return raw.data;
  if (Array.isArray(raw?.data?.data)) return raw.data.data;
  if (key && Array.isArray(raw?.[key])) return raw[key];
  if (key && Array.isArray(raw?.data?.[key])) return raw.data[key];
  if (key && Array.isArray(raw?.data?.data?.[key])) return raw.data.data[key];
  return [];
};

const getReadableErrorMessage = (error: any, fallback: string) => {
  const raw =
    error?.response?.data?.message ??
    error?.response?.data?.error ??
    error?.message;

  if (!raw) return fallback;

  const asText = typeof raw === 'string' ? raw : String(raw?.message ?? raw);
  const cleaned = asText
    .replace(/\[object Object\]/gi, '')
    .replace(/\s*:\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!cleaned) return fallback;
  if (/cashier\s*counter\s*session\s*is\s*closed/i.test(cleaned)) {
    return 'Cashier counter session is closed. Please start a session first.';
  }
  if (/waiter\s*counter\s*session\s*is\s*closed/i.test(cleaned)) {
    return 'Waiter counter session is closed. Please start a session first.';
  }

  return cleaned;
};

const escapeHtml = (value: any) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#039;');

const SIDEBAR_TILES = [
  { key: 'menu',          icon: UtensilsCrossed, label: 'Menu' },
  { key: 'product',       icon: Package,         label: 'Product' },
  { key: 'combo',         icon: Tag,             label: 'Combo Offers' },
  { key: 'orders',        icon: ShoppingCart,    label: 'Orders' },
  { key: 'kot',           icon: Printer,         label: 'KOT' },
  { key: 'live_counter',  icon: RefreshCw,       label: 'Live counter' },
  { key: 'close_session', icon: X,               label: 'Close Session' },
  { key: 'customer',      icon: Users,           label: 'Customer' },
  { key: 'edit_order',    icon: CreditCard,      label: 'Edit order' },
  { key: 'return_order',  icon: RotateCcw,       label: 'Return order' },
  { key: 'refresh',       icon: RefreshCw,       label: 'Refresh' },
  { key: 'half_half',     icon: MoreHorizontal,  label: 'Half & Half' },
  { key: 'modules',       icon: ArrowLeft,       label: 'Modules' },
];

const ORDER_TYPES = [
  { value: 'dine_in',   label: 'Dine In' },
  { value: 'take_away', label: 'Take Away' },
  { value: 'delivery',  label: 'Delivery' },
];

/* ════════════════════════════════════════════════════════ */
export default function POSTerminal({ isWaiter = false, onBack }: { isWaiter?: boolean; onBack?: () => void }) {
  const { width } = useWindowDimensions();
  const isWide = width > 920;
  const isTablet = isWide;
  const showInlineRightPanel = Platform.OS === 'web' ? width > 800 : width > 768;
  const sidebarWidth = 300;
  const rightWidth = showInlineRightPanel ? 500 : 0;
  const estimatedCenterWidth = Math.max(320, width - sidebarWidth - rightWidth - 20);
  const gridColumns = estimatedCenterWidth >= 820 ? 4 : estimatedCenterWidth >= 620 ? 3 : estimatedCenterWidth >= 420 ? 2 : 1;
  const searchBoxWidth = Math.min(900, Math.max(520, estimatedCenterWidth * 0.9));


  const { user } = useAuth();
  const userName = (user as any)?.name ?? (user as any)?.userName ?? 'Cashier';
  const orderTypes = isWaiter ? [{ value: 'dine_in', label: 'Dine In' }] : ORDER_TYPES;

  /* ── state ─────────────────────────────────────────────── */
  const [activeTab, setActiveTab] = useState<'menu'|'product'|'combo'|'orders'>('menu');
  const [searchQuery, setSearchQuery]   = useState('');
  const [orderType, setOrderType]       = useState('dine_in');
  const [selectedTable, setSelectedTable] = useState<any>(null);
  const [categories, setCategories]     = useState<any[]>([]);
  const [activeCat, setActiveCat]       = useState<any>(null);
  const [foodFilter, setFoodFilter]     = useState<'veg'|'nonveg'|null>(null);
  const [items, setItems]               = useState<any[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [tables, setTables]             = useState<any[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [selectedPayment, setSelectedPayment] = useState('cash');
  const [cart, setCart]                 = useState<any[]>([]);
  const [discount, setDiscount]         = useState('0');
  const [placing, setPlacing]           = useState(false);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName]   = useState('');
  const [showCart, setShowCart]          = useState(false);
  const [showOrderTypePicker, setShowOrderTypePicker] = useState(false);
  const [showTablePicker, setShowTablePicker]         = useState(false);
  const [ordersTab, setOrdersTab]                     = useState<'dine_in' | 'take_away'>('dine_in');
  const [takeAwayOrders, setTakeAwayOrders]           = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading]             = useState(false);
  const [showKotModal, setShowKotModal]               = useState(false);
  const [kotOrders, setKotOrders]                     = useState<any[]>([]);
  const [kotLoading, setKotLoading]                   = useState(false);
  const [showAddOnPicker, setShowAddOnPicker]         = useState(false);
  const [addonsLoading, setAddonsLoading]             = useState(false);
  const [addonChoices, setAddonChoices]               = useState<any[]>([]);
  const [addonTargetKey, setAddonTargetKey]           = useState<string | null>(null);
  const [showPaymentMethodPicker, setShowPaymentMethodPicker] = useState(false);
  const [selectedOtherPaymentMethod, setSelectedOtherPaymentMethod] = useState<any>(null);
  const [halfMode, setHalfMode]                       = useState(false);
  const [halfFirstPick, setHalfFirstPick]             = useState<any | null>(null);
  const [showOrderLookupModal, setShowOrderLookupModal] = useState(false);
  const [orderLookupMode, setOrderLookupMode]         = useState<'edit' | 'return'>('edit');
  const [orderLookupValue, setOrderLookupValue]       = useState('');
  const [editingOrderId, setEditingOrderId]           = useState<string | null>(null);
  const [sessionClosing, setSessionClosing]           = useState(false);
  const [showCloseSessionModal, setShowCloseSessionModal] = useState(false);
  const [closingBalance, setClosingBalance]           = useState('0');
  const [showSessionModal, setShowSessionModal]       = useState(false);
  const [openingSession, setOpeningSession]           = useState(false);
  const [openingBalance, setOpeningBalance]           = useState('0');
  const [counterOptions, setCounterOptions]           = useState<any[]>([]);
  const [waiterCounterOptions, setWaiterCounterOptions] = useState<any[]>([]);
  const [branchOptions, setBranchOptions]             = useState<any[]>([]);
  const [selectedCounterId, setSelectedCounterId]     = useState('');
  const [selectedWaiterCounterId, setSelectedWaiterCounterId] = useState('');
  const [selectedBranchId, setSelectedBranchId]       = useState('');
  const [showCounterPicker, setShowCounterPicker]     = useState(false);
  const [showWaiterCounterPicker, setShowWaiterCounterPicker] = useState(false);
  const [showBranchPicker, setShowBranchPicker]       = useState(false);
  const [orderNote, setOrderNote]                     = useState('');
  const [toast, setToast]               = useState('');
  const [itemsWrapWidth, setItemsWrapWidth] = useState(0);
  const [hoveredSidebarKey, setHoveredSidebarKey] = useState<string | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const panelAnim = useRef(new Animated.Value(0)).current;
  const catAnim = useRef(new Animated.Value(0)).current;
  const toastAnim = useRef(new Animated.Value(0)).current;
  const cartPulse = useRef(new Animated.Value(1)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;
  const debounceRef = useRef<any>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    toastAnim.setValue(0);
    Animated.spring(toastAnim, {
      toValue: 1,
      friction: 6,
      tension: 80,
      useNativeDriver: true,
    }).start();
    setTimeout(() => {
      Animated.timing(toastAnim, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }).start(() => setToast(''));
    }, 2200);
  };

  /* ── initial loads ──────────────────────────────────────── */
  useEffect(() => {
    posService.getCategories().then((d: any) => setCategories(Array.isArray(d) ? d : []));
    posService.getTables().then((d: any) => setTables(Array.isArray(d) ? d : []));
    posService.getPaymentMethods().then((d: any) => setPaymentMethods(Array.isArray(d) ? d : []));
  }, []);

  const loadSessionFormData = useCallback(async () => {
    try {
      if (isWaiter) {
        const [countersResult, waiterCountersResult] = await Promise.allSettled([
          posService.getCounters({ isInclude: true }),
          posService.getWaiterCounters({ isInclude: true, isLiveDetail: null, session_status: null }),
        ]);

        const countersList = countersResult.status === 'fulfilled'
          ? parseCollection(countersResult.value)
          : [];
        const waiterCountersList = waiterCountersResult.status === 'fulfilled'
          ? parseCollection(waiterCountersResult.value)
          : [];

        setCounterOptions(countersList);
        setWaiterCounterOptions(waiterCountersList);

        const availableCashierCounter = countersList.find((c: any) => {
          const status = c?.sessionDetail?.status ?? c?.sessionModel?.status;
          return status === 'open';
        });
        const availableWaiterCounter = waiterCountersList.find((c: any) => {
          const status = c?.sessionDetail?.status ?? c?.sessionModel?.status;
          return status !== 'open';
        });

        if (countersList.length > 0) {
          setSelectedCounterId((prev: string) => prev || counterId(availableCashierCounter ?? countersList[0]));
        }
        if (waiterCountersList.length > 0) {
          setSelectedWaiterCounterId((prev: string) => prev || counterId(availableWaiterCounter ?? waiterCountersList[0]));
        }
      } else {
        const [countersResult, branchesResult] = await Promise.allSettled([
          posService.getCounters({ isInclude: true }),
          posService.getBranches(),
        ]);

        const countersList = countersResult.status === 'fulfilled'
          ? parseCollection(countersResult.value)
          : [];
        const branchesList = branchesResult.status === 'fulfilled'
          ? parseCollection(branchesResult.value)
          : [];

        setCounterOptions(countersList);
        setBranchOptions(branchesList);

        if (countersList.length > 0) {
          setSelectedCounterId((prev: string) => prev || counterId(countersList[0]));
        }
        if (branchesList.length > 0) {
          setSelectedBranchId((prev: string) => prev || branchId(branchesList[0]));
        }
      }
    } catch {
      // Keep the modal usable even if one lookup endpoint is unavailable.
    }
  }, [isWaiter]);

  const ensureSessionActive = useCallback(async () => {
    try {
      const active = await posService.getActiveSession(isWaiter);
      const session = active?.data ?? active;
      const hasSession = !!session?.id;
      if (!hasSession) {
        await loadSessionFormData();
      }
      setShowSessionModal(!hasSession);
      return hasSession;
    } catch {
      await loadSessionFormData();
      setShowSessionModal(true);
      return false;
    }
  }, [isWaiter, loadSessionFormData]);

  useEffect(() => {
    ensureSessionActive();
  }, [ensureSessionActive]);

  const handleOpenSession = async () => {
    if (openingSession) return;
    if (!selectedCounterId) {
      showToast('Please select a counter');
      return;
    }

    if (isWaiter && !selectedWaiterCounterId) {
      showToast('Please select waiter counter');
      return;
    }

    const parsedOpening = Number(openingBalance || 0);
    if (!isWaiter && (!Number.isFinite(parsedOpening) || parsedOpening < 0)) {
      showToast('Enter a valid opening amount');
      return;
    }

    setOpeningSession(true);
    try {
      let payload: any;
      if (isWaiter) {
        const selectedCounter = counterOptions.find((c: any) => counterId(c) === String(selectedCounterId));
        const cashierSessionId = selectedCounter?.sessionDetail?.id ?? selectedCounter?.sessionModel?.id;
        if (!cashierSessionId) {
          showToast('Selected counter is not available');
          setOpeningSession(false);
          return;
        }

        payload = {
          cashier_session_id: cashierSessionId,
          waiter_counter_id: selectedWaiterCounterId,
        };
      } else {
        payload = {
          counter_id: selectedCounterId,
          openingBalance: parsedOpening,
        };
        if (selectedBranchId) payload.branch_id = selectedBranchId;
      }

      await posService.openSession(payload, isWaiter);
      setShowSessionModal(false);
      showToast('Session opened successfully');
    } catch (e: any) {
      showToast(getReadableErrorMessage(e, 'Failed to open session'));
    } finally {
      setOpeningSession(false);
    }
  };

  useEffect(() => {
    fadeAnim.setValue(0);
    panelAnim.setValue(0);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(panelAnim, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.exp),
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, panelAnim, activeTab, width]);

  /* ── category bubbles stagger ─────────────────────────── */
  useEffect(() => {
    if (categories.length > 0) {
      catAnim.setValue(0);
      Animated.timing(catAnim, {
        toValue: 1,
        duration: 600,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: true,
      }).start();
    }
  }, [categories, catAnim]);

  /* ── shimmer loop for card image overlays ─────────────── */
  useEffect(() => {
    Animated.loop(
      Animated.timing(shimmerAnim, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();
  }, [shimmerAnim]);

  /* ── cart badge pulse on change ───────────────────────── */
  useEffect(() => {
    if (cart.length > 0) {
      cartPulse.setValue(1.35);
      Animated.spring(cartPulse, {
        toValue: 1,
        friction: 3,
        tension: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [cart.length, cartPulse]);

  const mapOrderItemsToCart = (order: any) => {
    const rows = parseCollection(order?.items ?? order?.orderList ?? order?.data?.items ?? []);
    return rows.map((it: any, idx: number) => {
      const isHalf = !!(it.is_half ?? it.isHalf);
      const isCombo = !!(it.combo_offer_id ?? it.comboOfferId ?? it.comboOffer?.id);
      const type = isHalf ? 'half' : isCombo ? 'combo' : (it.menu_id ?? it.menuId ?? it.menu?.id) ? 'menu' : 'product';
      const id = String(it.menu_id ?? it.menuId ?? it.product_id ?? it.productId ?? it.combo_offer_id ?? it.comboOfferId ?? it.id ?? `line-${idx}`);
      const qty = Number(it.quantity ?? 1);
      const unitPrice = Number(it.unit_price ?? it.unitPrice ?? it.price ?? 0);
      const addons = parseCollection(it.order_item_addons ?? it.addOns ?? [], 'addons').map((a: any) => ({
        addon_id: a.addon_id ?? a.addOnId ?? a.id,
        addon_name: a.addon_name ?? a.addOnName ?? a.name,
        quantity: Number(a.quantity ?? 1),
        price: Number(a.price ?? 0),
        is_selected: true,
      }));

      return {
        id,
        cartKey: `${type}:${id}`,
        name: it.itemName ?? it.name ?? it.menu?.name ?? it.product?.name ?? it.comboOffer?.name ?? 'Item',
        price: unitPrice,
        qty,
        type,
        image: it.menu?.image ?? it.product?.image ?? null,
        isVeg: false,
        originalItem: it.menu ?? it.product ?? it.comboOffer ?? null,
        addons,
        half: isHalf ? {
          half_1_menu_id: String(it.half_1_menu_id ?? it.half1MenuId ?? ''),
          half_2_menu_id: String(it.half_2_menu_id ?? it.half2MenuId ?? ''),
          half_1_name: it.half_1_name ?? it.half1Name,
          half_2_name: it.half_2_name ?? it.half2Name,
        } : undefined,
      };
    });
  };

  const fetchTakeAwayOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const data = await posService.getOrders({ order_type: 'take_away' });
      setTakeAwayOrders(parseCollection(data));
    } catch {
      setTakeAwayOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  const fetchKotOrders = useCallback(async () => {
    setKotLoading(true);
    try {
      const active = await posService.getActiveSession(isWaiter);
      const session = active?.data ?? active;
      const sessionId = session?.id;
      if (!sessionId) {
        setKotOrders([]);
        return;
      }
      const data = await posService.getOrders({ session_id: sessionId, isItem: true });
      setKotOrders(parseCollection(data));
    } catch {
      setKotOrders([]);
    } finally {
      setKotLoading(false);
    }
  }, [isWaiter]);

  const handleOrderLookupSubmit = async () => {
    if (!orderLookupValue.trim()) {
      showToast('Enter order number');
      return;
    }
    try {
      const data = await posService.getOrderById(orderLookupValue.trim(), true);
      const order = data?.data ?? data;
      if (!order?.id) {
        showToast('Order not found');
        return;
      }

      const mapped = mapOrderItemsToCart(order);
      setCart(mapped);
      setOrderNote(String(order?.desc ?? order?.description ?? order?.note ?? ''));
      setEditingOrderId(orderLookupMode === 'edit' ? order.id : null);
      setShowOrderLookupModal(false);
      setOrderLookupValue('');
      showToast(orderLookupMode === 'edit' ? 'Order loaded for edit' : 'Order loaded for return');
    } catch (e: any) {
      showToast(getReadableErrorMessage(e, 'Order not found'));
    }
  };

  useEffect(() => {
    if (activeTab === 'orders' && ordersTab === 'take_away') {
      fetchTakeAwayOrders();
    }
  }, [activeTab, ordersTab, fetchTakeAwayOrders]);

  /* ── load items ─────────────────────────────────────────── */
  const loadItems = useCallback(async (query = searchQuery) => {
    if (activeTab === 'orders') {
      if (ordersTab === 'take_away') {
        setOrdersLoading(true);
        try {
          const data = await posService.getOrders({ order_type: 'take_away', order_number: query || undefined });
          setTakeAwayOrders(parseCollection(data));
        } catch {
          setTakeAwayOrders([]);
        } finally {
          setOrdersLoading(false);
        }
      }
      return;
    }
    setItemsLoading(true);
    try {
      const params: any = {};
      if (query) params.name = query;
      if (activeCat) params.category_id = activeCat;
      if (foodFilter === 'veg') params.is_veg = true;
      else if (foodFilter === 'nonveg') params.is_veg = false;
      let data = [];
      if (activeTab === 'combo') {
        data = parseCollection(await posService.getComboOffers({ name: query || undefined, is_active: true }));
      } else if (activeTab === 'product') {
        data = await posService.getProducts(params);
      } else {
        data = await posService.getMenuItems(params);
      }
      setItems(parseCollection(data));
    } catch {
      setItems([]);
    } finally {
      setItemsLoading(false);
    }
  }, [activeTab, activeCat, foodFilter, searchQuery, ordersTab]);

  useEffect(() => { loadItems(''); }, [activeTab, activeCat, foodFilter]); // eslint-disable-line

  /* ── search debounce ────────────────────────────────────── */
  const onSearch = (val: string) => {
    setSearchQuery(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => loadItems(val), 350);
  };

  /* ── cart helpers ───────────────────────────────────────── */
  const cartQty = (id: any, type: 'menu' | 'product' | 'combo') =>
    cart.find((c) => c.cartKey === `${type}:${id}`)?.qty ?? 0;

  const increaseQty = (cartKey: string) => {
    setCart((prev) => prev.map((c) => c.cartKey === cartKey ? { ...c, qty: c.qty + 1 } : c));
  };

  const getAddonTotal = (addons: any[] = []) => addons.reduce((sum, addOn) => {
    const price = Number(addOn?.price ?? 0);
    const qty = Number(addOn?.quantity ?? 1);
    return sum + (price * qty);
  }, 0);

  const addToCart = (item: any) => {
    const id = item.id;
    const price = itemPrice(item);
    const type: 'menu' | 'product' | 'combo' = activeTab === 'product' ? 'product' : activeTab === 'combo' ? 'combo' : 'menu';

    if (halfMode && (type === 'menu' || type === 'product')) {
      if (!halfFirstPick) {
        setHalfFirstPick({ id, name: itemName(item), price, type });
        showToast('Pick 2nd Half');
        return;
      }

      if (halfFirstPick.id === id) {
        showToast('Choose a different item for 2nd Half');
        return;
      }

      const sorted = [String(halfFirstPick.id), String(id)].sort();
      const cartKey = `half:${sorted.join('|')}`;
      const halfPrice = Math.max(Number(halfFirstPick.price ?? 0), Number(price ?? 0));
      const halfName = `Half ${halfFirstPick.name} + ${itemName(item)}`;

      setCart((prev) => {
        const ex = prev.find((c) => c.cartKey === cartKey);
        if (ex) return prev.map((c) => c.cartKey === cartKey ? { ...c, qty: c.qty + 1 } : c);
        return [
          ...prev,
          {
            id: cartKey,
            cartKey,
            name: halfName,
            price: halfPrice,
            qty: 1,
            type: 'half',
            isVeg: false,
            image: null,
            addons: [],
            half: {
              half_1_menu_id: String(halfFirstPick.id),
              half_2_menu_id: String(id),
              half_1_name: halfFirstPick.name,
              half_2_name: itemName(item),
            },
          },
        ];
      });

      setHalfFirstPick(null);
      showToast('Half & Half added');
      return;
    }

    const cartKey = `${type}:${id}`;
    setCart((prev) => {
      const ex = prev.find((c) => c.cartKey === cartKey);
      if (ex) return prev.map((c) => c.cartKey === cartKey ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, { id, cartKey, name: itemName(item), price, qty: 1,
        type,
        image: itemImg(item), isVeg: itemIsVeg(item), originalItem: item, addons: [] }];
    });
  };

  const decreaseQty = (cartKey: string) => setCart((prev) =>
    prev.map((c) => c.cartKey === cartKey ? { ...c, qty: c.qty - 1 } : c).filter((c) => c.qty > 0));
  const removeFromCart = (cartKey: string) => setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));

  const subtotal = useMemo(() => cart.reduce((s, c) => {
    const addonTotal = getAddonTotal(c.addons ?? []);
    return s + (c.price + addonTotal) * c.qty;
  }, 0), [cart]);
  const discountAmount = useMemo(() => (subtotal * Math.min(100, Math.max(0, Number(discount ?? 0)))) / 100, [subtotal, discount]);
  const total = Math.max(0, subtotal - discountAmount);

  const openAddOnPicker = async (row: any) => {
    if (!row || !['menu', 'product'].includes(row.type)) {
      showToast('Add-ons are available for menu/product items only');
      return;
    }
    setAddonTargetKey(row.cartKey);
    setAddonsLoading(true);
    try {
      const source = row.type === 'menu'
        ? await posService.getAddonsByMenu(row.id, { is_active: true })
        : await posService.getAddonsByProduct(row.id, { is_active: true });
      const base = parseCollection(source, 'addons');
      const selected = Array.isArray(row.addons) ? row.addons : [];
      const merged = base.map((a: any) => {
        const sel = selected.find((s: any) => String(s.addon_id) === String(a.id));
        return {
          addon_id: a.id,
          addon_name: a.name,
          price: Number(a.price ?? 0),
          quantity: Number(sel?.quantity ?? 1),
          is_selected: !!sel,
        };
      });
      setAddonChoices(merged);
      setShowAddOnPicker(true);
    } catch {
      showToast('Failed to load add-ons');
    } finally {
      setAddonsLoading(false);
    }
  };

  const applyAddOnsToCart = () => {
    if (!addonTargetKey) {
      setShowAddOnPicker(false);
      return;
    }
    const selected = addonChoices.filter((x) => x.is_selected).map((x) => ({
      addon_id: x.addon_id,
      addon_name: x.addon_name,
      price: Number(x.price ?? 0),
      quantity: Math.max(1, Number(x.quantity ?? 1)),
      is_selected: true,
    }));

    setCart((prev) => prev.map((row) => row.cartKey === addonTargetKey ? { ...row, addons: selected } : row));
    setShowAddOnPicker(false);
    showToast('Add-ons updated');
  };

  const handleCloseSession = async () => {
    if (sessionClosing) return;
    const parsedClosing = Number(closingBalance || 0);
    if (!Number.isFinite(parsedClosing) || parsedClosing < 0) {
      showToast('Enter a valid closing amount');
      return;
    }

    setSessionClosing(true);
    try {
      const active = await posService.getActiveSession(isWaiter);
      const session = active?.data ?? active;
      const id = session?.id;
      if (!id) {
        await loadSessionFormData();
        setShowCloseSessionModal(false);
        setShowSessionModal(true);
        showToast('No active session found. Please open a session.');
        return;
      }
      await posService.closeSession(id, { closingBalance: parsedClosing }, isWaiter);
      setShowCloseSessionModal(false);
      showToast('Session closed successfully');
      onBack?.();
    } catch (e: any) {
      showToast(getReadableErrorMessage(e, 'Failed to close session'));
    } finally {
      setSessionClosing(false);
    }
  };

  const buildPrintHtml = useCallback((type: 'KOT' | 'INVOICE') => {
    const now = new Date();
    const dateText = now.toLocaleString();
    const rows = cart.map((item: any, index: number) => {
      const addonText = (item.addons ?? []).map((a: any) => `+ ${a.addon_name} x${Number(a.quantity ?? 1)}`).join('<br/>');
      const itemTotal = (Number(item.price ?? 0) + getAddonTotal(item.addons ?? [])) * Number(item.qty ?? 1);
      return `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(item.name)}${addonText ? `<div class="addons">${addonText}</div>` : ''}</td>
          <td>${Number(item.qty ?? 1)}</td>
          <td>${Number(item.price ?? 0).toFixed(3)}</td>
          <td>${Number(itemTotal).toFixed(3)}</td>
        </tr>
      `;
    }).join('');

    const discountValue = Number(discount ?? 0);
    const tableLabel = selectedTable?.name ?? (selectedTable?.tableNumber ? `Table ${selectedTable.tableNumber}` : '-');

    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${type}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 16px; color: #111827; }
    h1 { font-size: 18px; margin: 0 0 8px; }
    .meta { font-size: 12px; margin-bottom: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border-bottom: 1px solid #d1d5db; padding: 6px 4px; text-align: left; vertical-align: top; }
    th:last-child, td:last-child { text-align: right; }
    .addons { color: #4b5563; font-size: 11px; margin-top: 4px; }
    .totals { margin-top: 12px; font-size: 12px; }
    .totals div { display: flex; justify-content: space-between; margin: 2px 0; }
    .total { font-weight: 700; border-top: 1px dashed #9ca3af; padding-top: 6px; margin-top: 6px; }
  </style>
</head>
<body>
  <h1>${type}</h1>
  <div class="meta">
    <div>Date: ${escapeHtml(dateText)}</div>
    <div>Cashier: ${escapeHtml(userName)}</div>
    <div>Order Type: ${escapeHtml(orderTypes.find((o) => o.value === orderType)?.label ?? orderType)}</div>
    <div>Table: ${escapeHtml(tableLabel)}</div>
    <div>Customer: ${escapeHtml(customerName || '-')} (${escapeHtml(customerPhone || '-')})</div>
  </div>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Item</th>
        <th>Qty</th>
        <th>Price</th>
        <th>Amount</th>
      </tr>
    </thead>
    <tbody>
      ${rows || '<tr><td colspan="5">No items</td></tr>'}
    </tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>${Number(subtotal).toFixed(3)} KD</span></div>
    <div><span>Discount</span><span>${Number(discountValue).toFixed(2)}%</span></div>
    <div class="total"><span>Total</span><span>${Number(total).toFixed(3)} KD</span></div>
  </div>
</body>
</html>`;
  }, [cart, customerName, customerPhone, discount, orderType, orderTypes, selectedTable, subtotal, total, userName]);

  const handlePrint = useCallback((type: 'KOT' | 'INVOICE') => {
    if (!cart.length) {
      showToast('Add at least one item before printing');
      return;
    }

    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      showToast('Printing is currently available on web POS');
      return;
    }

    const html = buildPrintHtml(type);
    const popup = window.open('', '_blank', 'width=420,height=700');
    if (!popup) {
      showToast('Enable popups to print');
      return;
    }

    popup.document.open();
    popup.document.write(html);
    popup.document.close();
    popup.focus();
    popup.onafterprint = () => popup.close();
    popup.print();
  }, [buildPrintHtml, cart.length]);

  /* ── place order ────────────────────────────────────────── */
  const handlePlaceOrder = async () => {
    const isTakeAwayOrDelivery = orderType === 'take_away' || orderType === 'delivery';
    const hasPaymentSelection = selectedPayment === 'cash' || selectedPayment === 'card' || (selectedPayment === 'other' && !!selectedOtherPaymentMethod?.id);

    if (cart.length === 0 && !editingOrderId) {
      showToast('Please select an item');
      return;
    }
    if (orderType === 'dine_in' && !selectedTable) {
      showToast('Please select a table');
      return;
    }
    if (isTakeAwayOrDelivery && !hasPaymentSelection) {
      showToast('Please select payment');
      return;
    }
    if (orderType === 'delivery') {
      showToast('Please select a delivery partner');
      return;
    }

    const hasInvalidItem = cart.some((row) => {
      const qty = Number(row?.qty ?? 0);
      const price = Number(row?.price ?? 0);
      if (qty <= 0 || price < 0) return true;
      if (row?.type === 'half') {
        return !row?.half?.half_1_menu_id || !row?.half?.half_2_menu_id;
      }
      return !row?.id;
    });
    if (hasInvalidItem) {
      showToast('Please re-check cart items');
      return;
    }

    setPlacing(true);
    try {
      const paymentMode = selectedPayment === 'cash' ? 'cash' : selectedPayment === 'card' ? 'card' : 'other';
      if (paymentMode === 'other' && !selectedOtherPaymentMethod?.id) {
        showToast('Please select payment method');
        setPlacing(false);
        return;
      }
      const payload: any = {
        ...(editingOrderId ? { id: editingOrderId } : {}),
        orderType,
        ...(isWaiter ? { isWaiter: true } : {}),
        ...(orderNote?.trim() ? { desc: orderNote.trim() } : {}),
        discount: Number(discount) || 0,
        payment: [{
          paymentMode,
          amount: total,
          ...(paymentMode === 'other' ? {
            payment_method_id: selectedOtherPaymentMethod?.id,
            name: selectedOtherPaymentMethod?.name,
            code: selectedOtherPaymentMethod?.code,
          } : {}),
        }],
        items: cart.map((c) => ({
          ...(c.type === 'menu' ? { menu_id: c.id } : {}),
          ...(c.type === 'product' ? { product_id: c.id } : {}),
          ...(c.type === 'combo' ? { combo_offer_id: c.id } : {}),
          ...(c.type === 'half' ? {
            is_half: true,
            half_1_menu_id: c.half?.half_1_menu_id,
            half_2_menu_id: c.half?.half_2_menu_id,
            half_1_name: c.half?.half_1_name,
            half_2_name: c.half?.half_2_name,
          } : {}),
          quantity: c.qty,
          unit_price: c.price,
          unitPrice: c.price,
          addons: (c.addons ?? []).map((a: any) => ({
            addon_id: a.addon_id,
            quantity: Number(a.quantity ?? 1),
            is_selected: true,
          })),
        })),
      };
      if (orderType === 'dine_in' && selectedTable) payload.table = [{ table_id: selectedTable.id }];
      if (customerPhone) payload.customer_number = customerPhone;
      if (customerName) payload.customer_name = customerName;
      if (editingOrderId) {
        await posService.updateInvoice(payload);
      } else {
        await posService.placeOrder(payload);
      }
      setCart([]); setCustomerPhone(''); setCustomerName(''); setDiscount('0'); setSelectedTable(null); setHalfFirstPick(null); setEditingOrderId(null); setOrderNote('');
      showToast(editingOrderId ? 'Order updated successfully!' : 'Order placed successfully!');
      setShowCart(false);
    } catch (e: any) {
      const msg = getReadableErrorMessage(e, 'Failed to place order');
      showToast(msg);
      if (/session\s*is\s*closed/i.test(msg)) {
        await loadSessionFormData();
        setShowSessionModal(true);
      }
    } finally {
      setPlacing(false);
    }
  };

  const cartCount = cart.reduce((s, c) => s + c.qty, 0);
  const activeTabTitle = activeTab === 'product'
    ? 'Products'
    : activeTab === 'combo'
    ? 'Combo Offers'
    : activeTab === 'orders'
    ? 'Orders'
    : 'Menu';
  const itemCardWidth = useMemo(() => {
    const fallback = Math.max(320, estimatedCenterWidth);
    const usable = Math.max(180, (itemsWrapWidth || fallback) - 20);
    const gaps = (gridColumns - 1) * 8;
    return Math.max(182, Math.min(264, (usable - gaps) / gridColumns));
  }, [estimatedCenterWidth, gridColumns, itemsWrapWidth]);

  /* ════════════════ RENDER ════════════════════════════════ */
  const contentTranslateY = fadeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });
  const panelTranslateX = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [32, 0],
  });
  const activeIconScale = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1],
  });
  const activeIconOpacity = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.55, 1],
  });
  const searchShineTranslateX = panelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-220, searchBoxWidth + 80],
  });
  const searchShineOpacity = panelAnim.interpolate({
    inputRange: [0, 0.25, 0.75, 1],
    outputRange: [0, 0.55, 0.25, 0],
  });

  return (
    <View style={styles.terminal}>
      <StatusBar barStyle="light-content" />
      <LinearGradient
        colors={['#f8fafb', '#f1f5f9', '#ffffff']}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.bgGlow} />

      {/* ── SIDEBAR ── */}
      <BlurView intensity={42} tint="light" style={[styles.sidebar, { width: sidebarWidth, paddingTop: Platform.OS === 'ios' ? 44 : (StatusBar.currentHeight ?? 0) + 10 }]}>
        <View style={styles.sidebarHeader}>
          <View style={styles.sidebarLogoIconBox}>
             <Image 
               source={require('../../../assets/images/brand_logo_a.png')} 
               style={styles.sidebarLogoIcon} 
               resizeMode="contain"
             />
          </View>
        </View>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sidebarMenuList}>
          {SIDEBAR_TILES.map((tile) => {
            const Icon = tile.icon;
            const isActive =
              activeTab === tile.key ||
              (tile.key === 'menu' && (activeTab === 'menu' || activeTab === 'product' || activeTab === 'combo')) ||
              (tile.key === 'half_half' && halfMode);
            const isHovered = hoveredSidebarKey === tile.key;

            const hoverProps: any = Platform.OS === 'web'
              ? {
                  onHoverIn: () => setHoveredSidebarKey(tile.key),
                  onHoverOut: () => setHoveredSidebarKey((prev) => (prev === tile.key ? null : prev)),
                }
              : {};

            return (
              <TouchableOpacity
                key={tile.key}
                style={[
                  styles.sidebarMenuItem,
                  isActive && styles.sidebarMenuItemActive,
                  !isActive && isHovered && styles.sidebarMenuItemHover,
                ]}
                {...hoverProps}
                onPress={() => {
                  if (['menu', 'product', 'combo', 'orders'].includes(tile.key)) {
                    setActiveTab(tile.key as any);
                    setActiveCat(null);
                  } else if (tile.key === 'kot') {
                    setShowKotModal(true);
                    fetchKotOrders();
                  } else if (tile.key === 'refresh') {
                    loadItems(searchQuery);
                    if (activeTab === 'orders' && ordersTab === 'take_away') fetchTakeAwayOrders();
                    showToast('Refreshed');
                  } else if (tile.key === 'close_session') {
                    setClosingBalance(Number(total || 0).toFixed(3));
                    setShowCloseSessionModal(true);
                  } else if (tile.key === 'half_half') {
                    setHalfMode((prev) => !prev);
                    setHalfFirstPick(null);
                  } else if (tile.key === 'edit_order') {
                    setOrderLookupMode('edit');
                    setShowOrderLookupModal(true);
                  } else if (tile.key === 'return_order') {
                    setOrderLookupMode('return');
                    setShowOrderLookupModal(true);
                  } else if (tile.key === 'modules') {
                    onBack?.();
                  } else {
                    showToast(`${tile.label} is coming soon`);
                  }
                }}
              >
                {isActive && <View style={styles.activeSidebarIndicator} />}
                <Animated.View
                  style={[
                    styles.sidebarIconWrap,
                    isActive && styles.sidebarIconWrapActive,
                    !isActive && isHovered && styles.sidebarIconWrapHover,
                    isActive && {
                      opacity: activeIconOpacity,
                      transform: [{ scale: activeIconScale }],
                    },
                  ]}
                >
                  <Icon size={18} color={isActive ? '#ffffff' : isHovered ? '#0f7c74' : '#70828c'} />
                </Animated.View>
                {isTablet && (
                  <Text
                    style={[
                      styles.sidebarMenuText,
                      isActive && styles.sidebarMenuTextActive,
                      !isActive && isHovered && styles.sidebarMenuTextHover,
                    ]}
                  >
                    {tile.label}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </BlurView>

      {/* ── CENTER + TOP ── */}
      <View style={styles.centerWrap}>
        <Animated.View style={[styles.contentPadding, { opacity: fadeAnim, transform: [{ translateY: contentTranslateY }] }] }>
          <BlurView intensity={58} tint="light" style={styles.topbar}>
            <View style={[styles.searchBox, isWide && { flex: 0, width: searchBoxWidth }] }>
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.searchGlassSweep,
                  {
                    opacity: searchShineOpacity,
                    transform: [{ translateX: searchShineTranslateX }],
                  },
                ]}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search restaurant, Food, Cuisine or a Dish"
                placeholderTextColor="#94a3b8"
                value={searchQuery}
                onChangeText={onSearch}
              />
              <Search size={18} color="#94a3b8" />
            </View>

            <TouchableOpacity style={styles.topbarSelect} onPress={() => setShowOrderTypePicker(true)}>
              <View>
                <Text style={styles.topbarSelectLabel}>Order Type</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={styles.topbarSelectValue}>
                    {orderTypes.find((o) => o.value === orderType)?.label ?? 'Dine In'}
                  </Text>
                  <ChevronDown size={14} color="#0d9488" />
                </View>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.topbarSelect, orderType !== 'dine_in' && { opacity: 0.4 }]}
              disabled={orderType !== 'dine_in'}
              onPress={() => setShowTablePicker(true)}
            >
              <View>
                <Text style={styles.topbarSelectLabel}>Table</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={styles.topbarSelectValue} numberOfLines={1}>
                    {selectedTable ? (selectedTable.name ?? `Table ${selectedTable.tableNumber ?? ''}`) : 'Select Table'}
                  </Text>
                  <ChevronDown size={14} color="#0d9488" />
                </View>
              </View>
            </TouchableOpacity>

            {!showInlineRightPanel && <TouchableOpacity style={styles.cartBtn} onPress={() => setShowCart(true)}>
              <ShoppingCart size={18} color="#0d9488" />
              {cartCount > 0 && (
                <Animated.View style={[styles.cartBadge, { transform: [{ scale: cartPulse }] }]}>
                  <Text style={styles.cartBadgeText}>{cartCount}</Text>
                </Animated.View>
              )}
            </TouchableOpacity>}
          </BlurView>

          {activeTab !== 'orders' ? (
            <>
              <BlurView intensity={52} tint="light" style={styles.catalogHeaderCard}>
                <View style={styles.catalogHeaderRow}>
                  <View>
                    <Text style={styles.sectionTitle}>Categories</Text>
                    <Text style={styles.sectionSubTitle}>10+ new Categories added this week</Text>
                  </View>
                  <TouchableOpacity onPress={() => setActiveCat(null)}>
                    <View style={styles.viewAllBtn}>
                      <Text style={styles.viewMoreLink}>View all</Text>
                      <ChevronDown size={14} color="#000" style={{ transform: [{ rotate: '-90deg' }] }} />
                    </View>
                  </TouchableOpacity>
                </View>

                {categories.length > 0 && (
                  <ScrollView
                    horizontal={categories.length > 5}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={[
                      styles.catStripContent,
                      categories.length <= 5 && styles.catStripContentFull,
                    ]}
                  >
                    {categories.map((cat, catIdx) => {
                      const stagger = Math.min(0.7, catIdx * 0.1);
                      const catScale = catAnim.interpolate({
                        inputRange: [0, Math.max(stagger, 0.01), Math.min(stagger + 0.35, 1)],
                        outputRange: [0.5, 0.5, 1],
                        extrapolate: 'clamp',
                      });
                      const catOp = catAnim.interpolate({
                        inputRange: [0, Math.max(stagger, 0.01), Math.min(stagger + 0.35, 1)],
                        outputRange: [0, 0, 1],
                        extrapolate: 'clamp',
                      });
                      return (
                        <Animated.View
                          key={cat.id}
                          style={[
                            styles.catBubbleWrap,
                            categories.length <= 5 && styles.catBubbleWrapFull,
                            { opacity: catOp, transform: [{ scale: catScale }] },
                          ]}
                        >
                          <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() => setActiveCat((p: any) => p === cat.id ? null : cat.id)}
                          >
                            <View style={[styles.catBubble, activeCat === cat.id && styles.catBubbleActive]}>
                              {cat.image ? (
                                <Image source={{ uri: cat.image }} style={styles.catBubbleImage} resizeMode="contain" />
                              ) : (
                                <UtensilsCrossed size={18} color={activeCat === cat.id ? '#fff' : '#1a5e52'} />
                              )}
                            </View>
                          </TouchableOpacity>
                          <Text style={[styles.catBubbleText, activeCat === cat.id && styles.catBubbleTextActive]} numberOfLines={1}>{cat.name}</Text>
                        </Animated.View>
                      );
                    })}
                  </ScrollView>
                )}

                <View style={styles.popularHeaderRow}>
                  <View style={styles.popularTitleGroup}>
                    <Text style={styles.sectionTitle}>Popular Dishes</Text>
                    <Text style={styles.sectionSubTitle}>20+ new dishes this week</Text>
                  </View>
                  <View style={styles.filterBar}>
                    <TouchableOpacity
                      style={[styles.vegPill, foodFilter === 'veg' && styles.vegPillActive]}
                      onPress={() => setFoodFilter((p) => p === 'veg' ? null : 'veg')}
                    >
                      <View style={[styles.foodDot, { backgroundColor: '#2ca44e' }]} />
                      <Text style={[styles.vegPillText, foodFilter === 'veg' && { color: '#fff' }]}>Veg</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.nonvegPill, foodFilter === 'nonveg' && styles.nonvegPillActive]}
                      onPress={() => setFoodFilter((p) => p === 'nonveg' ? null : 'nonveg')}
                    >
                      <View style={[styles.foodDot, { backgroundColor: '#d43a3a' }]} />
                      <Text style={[styles.nonvegPillText, foodFilter === 'nonveg' && { color: '#fff' }]}>Nonveg</Text>
                    </TouchableOpacity>
                    {(foodFilter || activeCat) && (
                      <TouchableOpacity style={styles.clearFilterBtn} onPress={() => { setFoodFilter(null); setActiveCat(null); }}>
                        <Text style={styles.clearFilter}>Clear</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => {}}>
                    <View style={styles.viewAllBtn}>
                      <Text style={styles.viewMoreLink}>View More</Text>
                      <ChevronDown size={14} color="#000" style={{ transform: [{ rotate: '-90deg' }] }} />
                    </View>
                  </TouchableOpacity>
                </View>
              </BlurView>

              {itemsLoading ? (
                <View style={styles.loadingCenter}><ActivityIndicator size="large" color="#1a5e52" /></View>
              ) : (
                <View style={styles.itemsArea} onLayout={(e) => setItemsWrapWidth(e.nativeEvent.layout.width)}>
                  <FlatList
                    data={items}
                    keyExtractor={(item) => String(item.id)}
                    numColumns={gridColumns}
                    key={`grid-${gridColumns}`}
                    contentContainerStyle={styles.itemsGrid}
                    columnWrapperStyle={gridColumns > 1 ? styles.itemsGridRow : undefined}
                    ListEmptyComponent={<Text style={styles.noItems}>No items found.</Text>}
                    renderItem={({ item, index }) => {
                      const currentType = activeTab === 'product' ? 'product' : activeTab === 'combo' ? 'combo' : 'menu';
                      const qty = cartQty(item.id, currentType);
                      const img = itemImg(item);
                      const price = itemPrice(item);
                      const cardTranslateY = fadeAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [32 + (index % gridColumns) * 5, 0],
                      });
                      const cardScale = fadeAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.87, 1],
                      });
                      const stagger = Math.min(0.55, index * 0.07);
                      const cardOp = fadeAnim.interpolate({
                        inputRange: [0, Math.max(stagger, 0.01), Math.min(stagger + 0.42, 1)],
                        outputRange: [0, 0, 1],
                      });
                      return (
                        <Animated.View
                          style={[
                            styles.itemCardWrap,
                            { opacity: cardOp, transform: [{ translateY: cardTranslateY }, { scale: cardScale }] },
                          ]}
                        >
                          <TouchableOpacity activeOpacity={0.85} style={[styles.itemCard, { width: itemCardWidth }]} onPress={() => addToCart(item)}>
                            <LinearGradient
                              colors={['#1f9d94', '#17958c', '#14847c']}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 1 }}
                              style={styles.itemCardBg}
                            >
                              <View style={styles.itemImageContainer}>
                                {img ? (
                                  <Image source={{ uri: img }} style={styles.itemImage} resizeMode="cover" />
                                ) : (
                                  <View style={styles.itemImageFallback}>
                                    <UtensilsCrossed size={34} color="#0d9488" />
                                  </View>
                                )}
                                <Animated.View
                                  pointerEvents="none"
                                  style={[
                                    styles.imageShimmer,
                                    {
                                      opacity: shimmerAnim.interpolate({
                                        inputRange: [0, 0.35, 0.65, 1],
                                        outputRange: [0, 0.28, 0, 0],
                                      }),
                                      transform: [{
                                        translateX: shimmerAnim.interpolate({
                                          inputRange: [0, 1],
                                          outputRange: [-itemCardWidth, itemCardWidth * 1.2],
                                        }),
                                      }],
                                    },
                                  ]}
                                />
                              </View>

                              <View style={styles.itemDetails}>
                                <Text style={styles.itemTitle} numberOfLines={2}>{itemName(item)}</Text>
                                <View style={styles.itemPriceWrap}>
                                  <Text style={styles.itemStartFrom}>Starting from</Text>
                                  <Text style={styles.itemPriceText}>{fmt(price)}</Text>
                                </View>

                                <View style={styles.itemMeta}>
                                  {qty > 0 ? (
                                    <View style={styles.itemCartBadge}>
                                      <Text style={styles.itemCartBadgeTxt}>In Cart · {qty}</Text>
                                    </View>
                                  ) : (
                                    <View style={styles.itemRating}>
                                      <Text style={styles.itemRatingStar}>★</Text>
                                      <Text style={styles.itemRatingText}>4.5</Text>
                                    </View>
                                  )}
                                  {!!itemCode(item) && (
                                    <View style={styles.itemSales}>
                                      <Text style={styles.itemSalesCount} numberOfLines={1}>
                                        {String(itemCode(item)).slice(0, 8)}
                                      </Text>
                                      <Text style={styles.itemSalesText}>Code</Text>
                                    </View>
                                  )}
                                </View>
                              </View>
                            </LinearGradient>
                          </TouchableOpacity>
                        </Animated.View>
                      );
                    }}
                  />
                </View>
              )}
            </>
          ) : (
            <View style={styles.itemsArea}>
              <View style={styles.ordersTabRow}>
                <TouchableOpacity style={[styles.ordersTabBtn, ordersTab === 'dine_in' && styles.ordersTabBtnActive]} onPress={() => setOrdersTab('dine_in')}>
                  <Text style={[styles.ordersTabText, ordersTab === 'dine_in' && styles.ordersTabTextActive]}>Dine In</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.ordersTabBtn, ordersTab === 'take_away' && styles.ordersTabBtnActive]} onPress={() => setOrdersTab('take_away')}>
                  <Text style={[styles.ordersTabText, ordersTab === 'take_away' && styles.ordersTabTextActive]}>Take away</Text>
                </TouchableOpacity>
              </View>

              {ordersLoading ? (
                <View style={styles.loadingCenter}><ActivityIndicator size="large" color="#1a5e52" /></View>
              ) : ordersTab === 'dine_in' ? (
                <FlatList
                  data={tables}
                  keyExtractor={(item) => String(item.id)}
                  numColumns={gridColumns}
                  key={`orders-dine-${gridColumns}`}
                  contentContainerStyle={styles.itemsGrid}
                  columnWrapperStyle={gridColumns > 1 ? styles.itemsGridRow : undefined}
                  ListEmptyComponent={<Text style={styles.noItems}>No tables found.</Text>}
                  renderItem={({ item }) => (
                    <TouchableOpacity style={[styles.orderCard, { width: itemCardWidth }]} onPress={() => {
                      setSelectedTable(item);
                      setOrderType('dine_in');
                      showToast(`Selected ${item.name ?? `Table ${item.tableNumber ?? ''}`}`);
                    }}>
                      <Text style={styles.orderCardTitle}>{item.name ?? `Table ${item.tableNumber ?? ''}`}</Text>
                      <Text style={styles.orderCardSub}>total seats : {item.totalSeats ?? item.total_seats ?? '-'}</Text>
                    </TouchableOpacity>
                  )}
                />
              ) : (
                <FlatList
                  data={takeAwayOrders}
                  keyExtractor={(item) => String(item.id)}
                  numColumns={gridColumns}
                  key={`orders-take-${gridColumns}`}
                  contentContainerStyle={styles.itemsGrid}
                  columnWrapperStyle={gridColumns > 1 ? styles.itemsGridRow : undefined}
                  ListEmptyComponent={<Text style={styles.noItems}>No orders found.</Text>}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={[styles.orderCard, { width: itemCardWidth }]}
                      onPress={() => {
                        setCart(mapOrderItemsToCart(item));
                        setOrderNote(String(item?.desc ?? item?.description ?? item?.note ?? ''));
                        setEditingOrderId(item.id ?? null);
                        showToast('Order loaded');
                      }}
                    >
                      <Text style={styles.orderCardTitle}>{item.orderNumber ?? item.order_number ?? item.id}</Text>
                      <Text style={styles.orderCardSub}>Type: Take away</Text>
                      <Text style={styles.orderCardSub}>Total: {fmt(item.finalAmount ?? item.final_amount ?? 0)}</Text>
                    </TouchableOpacity>
                  )}
                />
              )}
            </View>
          )}
        </Animated.View>
      </View>

      {/* ── RIGHT PANEL (tablet only inline) ── */}
      {showInlineRightPanel && (
        <Animated.View style={{ opacity: panelAnim, transform: [{ translateX: panelTranslateX }] }}>
          <RightPanel
            rightWidth={rightWidth}
            customerPhone={customerPhone} setCustomerPhone={setCustomerPhone}
            customerName={customerName} setCustomerName={setCustomerName}
            orderNote={orderNote} setOrderNote={setOrderNote}
            cart={cart} discount={discount} setDiscount={setDiscount}
            subtotal={subtotal} total={total}
            selectedPayment={selectedPayment} setSelectedPayment={setSelectedPayment}
            paymentMethods={paymentMethods}
            selectedOtherPaymentMethod={selectedOtherPaymentMethod}
            setShowPaymentMethodPicker={setShowPaymentMethodPicker}
            addToCart={addToCart} increaseQty={increaseQty} decreaseQty={decreaseQty} removeFromCart={removeFromCart}
            openAddOnPicker={openAddOnPicker}
              onPrintKot={() => handlePrint('KOT')}
              onPrintInvoice={() => handlePrint('INVOICE')}
            placing={placing} handlePlaceOrder={handlePlaceOrder}
          />
        </Animated.View>
      )}

      {/* ── Cart modal (mobile) ── */}
      <Modal visible={showCart} animationType="slide" onRequestClose={() => setShowCart(false)}>
        <BlurView intensity={90} tint="light" style={{ flex: 1 }}>
          <View style={styles.cartModalHeader}>
            <Text style={styles.cartModalTitle}>Order Details</Text>
            <TouchableOpacity onPress={() => setShowCart(false)}>
              <X size={24} color="#1a2e28" />
            </TouchableOpacity>
          </View>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 20 }}>
            <RightPanel
              customerPhone={customerPhone} setCustomerPhone={setCustomerPhone}
              customerName={customerName} setCustomerName={setCustomerName}
              orderNote={orderNote} setOrderNote={setOrderNote}
              cart={cart} discount={discount} setDiscount={setDiscount}
              subtotal={subtotal} total={total}
              selectedPayment={selectedPayment} setSelectedPayment={setSelectedPayment}
              paymentMethods={paymentMethods}
              selectedOtherPaymentMethod={selectedOtherPaymentMethod}
              setShowPaymentMethodPicker={setShowPaymentMethodPicker}
              addToCart={addToCart} increaseQty={increaseQty} decreaseQty={decreaseQty} removeFromCart={removeFromCart}
              openAddOnPicker={openAddOnPicker}
              onPrintKot={() => handlePrint('KOT')}
              onPrintInvoice={() => handlePrint('INVOICE')}
              placing={placing} handlePlaceOrder={handlePlaceOrder}
              inline
            />
          </ScrollView>
        </BlurView>
      </Modal>

      {/* Order type picker */}
      <PickerModal
        visible={showOrderTypePicker}
        options={orderTypes}
        selected={orderType}
        onSelect={(v: string) => { setOrderType(v); setSelectedTable(null); setShowOrderTypePicker(false); }}
        onClose={() => setShowOrderTypePicker(false)}
      />
      {/* Table picker */}
      <PickerModal
        visible={showTablePicker}
        options={[{ value: '', label: 'Select Table' }, ...tables.map((t) => ({
          value: t.id,
          label: t.name ?? `Table ${t.tableNumber ?? t.table_number ?? ''}`,
          obj: t,
        }))]}
        selected={selectedTable?.id ?? ''}
        onSelect={(v: string, opt: any) => { setSelectedTable(opt?.obj ?? null); setShowTablePicker(false); }}
        onClose={() => setShowTablePicker(false)}
      />

      <Modal
        visible={showSessionModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (showSessionModal && !openingSession) setShowSessionModal(false);
        }}
      >
        <View style={styles.addonModalBackdrop}>
          <BlurView intensity={85} tint="light" style={styles.sessionModalCard}>
            <Text style={styles.sessionModalTitle}>{isWaiter ? 'Open Waiter Counter Session' : 'Open Counter Session'}</Text>

            <Text style={styles.sessionFieldLabel}>Select Counter</Text>
            <TouchableOpacity style={styles.sessionPickerBtn} onPress={() => setShowCounterPicker(true)}>
              <Text style={styles.sessionPickerTxt}>
                {(() => {
                  const selectedCounter = counterOptions.find((c: any) => counterId(c) === String(selectedCounterId));
                  if (!selectedCounter) return 'Select counter';
                  if (isWaiter) {
                    const sessionStatus = selectedCounter?.sessionDetail?.status ?? selectedCounter?.sessionModel?.status;
                    return `${counterLabel(selectedCounter)}${sessionStatus === 'open' ? ' ( Available )' : ' ( Not Available )'}`;
                  }
                  return counterLabel(selectedCounter);
                })()}
              </Text>
              <ChevronDown size={16} color="#0d9488" />
            </TouchableOpacity>

            {isWaiter ? (
              <>
                <Text style={styles.sessionFieldLabel}>Select Waiter Counter</Text>
                <TouchableOpacity style={styles.sessionPickerBtn} onPress={() => setShowWaiterCounterPicker(true)}>
                  <Text style={styles.sessionPickerTxt}>
                    {(() => {
                      const selectedWaiterCounter = waiterCounterOptions.find((c: any) => counterId(c) === String(selectedWaiterCounterId));
                      if (!selectedWaiterCounter) return 'Select waiter counter';
                      const sessionStatus = selectedWaiterCounter?.sessionDetail?.status ?? selectedWaiterCounter?.sessionModel?.status;
                      return `${counterLabel(selectedWaiterCounter)}${sessionStatus === 'open' ? ' ( Not Available )' : ' ( Available )'}`;
                    })()}
                  </Text>
                  <ChevronDown size={16} color="#0d9488" />
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.sessionFieldLabel}>Select Branch</Text>
                <TouchableOpacity style={styles.sessionPickerBtn} onPress={() => setShowBranchPicker(true)}>
                  <Text style={styles.sessionPickerTxt}>
                    {branchLabel(branchOptions.find((b: any) => branchId(b) === String(selectedBranchId))) || 'Select branch (optional)'}
                  </Text>
                  <ChevronDown size={16} color="#0d9488" />
                </TouchableOpacity>

                <Text style={styles.sessionFieldLabel}>Opening Amount</Text>
                <TextInput
                  style={styles.sessionAmountInput}
                  value={openingBalance}
                  onChangeText={setOpeningBalance}
                  placeholder="Enter opening amount"
                  placeholderTextColor="#94a3b8"
                  keyboardType="decimal-pad"
                />
              </>
            )}

            <View style={styles.sessionModalActions}>
              <TouchableOpacity
                style={styles.sessionCancelBtn}
                onPress={() => setShowSessionModal(false)}
                disabled={openingSession}
              >
                <Text style={styles.sessionCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.sessionApplyBtn, openingSession && { opacity: 0.7 }]}
                onPress={handleOpenSession}
                disabled={openingSession}
              >
                {openingSession ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.sessionApplyTxt}>Open Session</Text>}
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      </Modal>

      <Modal
        visible={showCloseSessionModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!sessionClosing) setShowCloseSessionModal(false);
        }}
      >
        <View style={styles.addonModalBackdrop}>
          <BlurView intensity={85} tint="light" style={styles.sessionModalCard}>
            <Text style={styles.sessionModalTitle}>Close Counter Session</Text>
            <Text style={styles.sessionFieldLabel}>Closing Amount</Text>
            <TextInput
              style={styles.sessionAmountInput}
              value={closingBalance}
              onChangeText={setClosingBalance}
              placeholder="Enter closing amount"
              placeholderTextColor="#94a3b8"
              keyboardType="decimal-pad"
            />

            <View style={styles.sessionModalActions}>
              <TouchableOpacity
                style={styles.sessionCancelBtn}
                onPress={() => setShowCloseSessionModal(false)}
                disabled={sessionClosing}
              >
                <Text style={styles.sessionCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.sessionApplyBtn, sessionClosing && { opacity: 0.7 }]}
                onPress={handleCloseSession}
                disabled={sessionClosing}
              >
                {sessionClosing ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.sessionApplyTxt}>Close Session</Text>}
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      </Modal>

      <PickerModal
        visible={showCounterPicker}
        options={counterOptions.map((c: any) => {
          const status = c?.sessionDetail?.status ?? c?.sessionModel?.status;
          const labelBase = counterLabel(c);
          if (!isWaiter) return { value: counterId(c), label: labelBase };
          return { value: counterId(c), label: `${labelBase}${status === 'open' ? ' ( Available )' : ' ( Not Available )'}` };
        })}
        selected={selectedCounterId}
        onSelect={(v: string) => { setSelectedCounterId(v); setShowCounterPicker(false); }}
        onClose={() => setShowCounterPicker(false)}
      />

      <PickerModal
        visible={showWaiterCounterPicker}
        options={waiterCounterOptions.map((c: any) => {
          const status = c?.sessionDetail?.status ?? c?.sessionModel?.status;
          const labelBase = counterLabel(c);
          return { value: counterId(c), label: `${labelBase}${status === 'open' ? ' ( Not Available )' : ' ( Available )'}` };
        })}
        selected={selectedWaiterCounterId}
        onSelect={(v: string) => { setSelectedWaiterCounterId(v); setShowWaiterCounterPicker(false); }}
        onClose={() => setShowWaiterCounterPicker(false)}
      />

      <PickerModal
        visible={showBranchPicker}
        options={[
          { value: '', label: 'None' },
          ...branchOptions
            .map((b: any) => ({ value: branchId(b), label: branchLabel(b) || branchId(b) }))
            .filter((b: any) => !!b.value),
        ]}
        selected={selectedBranchId}
        onSelect={(v: string) => { setSelectedBranchId(v); setShowBranchPicker(false); }}
        onClose={() => setShowBranchPicker(false)}
      />

      <Modal visible={showPaymentMethodPicker} transparent animationType="fade" onRequestClose={() => setShowPaymentMethodPicker(false)}>
        <View style={styles.addonModalBackdrop}>
          <BlurView intensity={80} tint="light" style={styles.addonModalCard}>
            <Text style={styles.addonModalTitle}>Select Payment Method</Text>
            <ScrollView style={{ maxHeight: 320 }}>
              {paymentMethods.map((m: any) => (
                <TouchableOpacity
                  key={String(m.id)}
                  style={styles.paymentMethodRow}
                  onPress={() => {
                    setSelectedOtherPaymentMethod(m);
                    setShowPaymentMethodPicker(false);
                  }}
                >
                  <View>
                    <Text style={styles.paymentMethodName}>{m.name}</Text>
                    <Text style={styles.paymentMethodCode}>{m.code}</Text>
                  </View>
                  <View style={[styles.paymentMethodDot, selectedOtherPaymentMethod?.id === m.id && styles.paymentMethodDotActive]} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </BlurView>
        </View>
      </Modal>

      <Modal visible={showKotModal} transparent animationType="fade" onRequestClose={() => setShowKotModal(false)}>
        <View style={styles.addonModalBackdrop}>
          <BlurView intensity={80} tint="light" style={[styles.addonModalCard, { maxWidth: 860 }]}>
            <View style={styles.kotHeader}>
              <Text style={styles.addonModalTitle}>Running KOTs</Text>
              <TouchableOpacity onPress={() => setShowKotModal(false)}><X size={20} color="#334155" /></TouchableOpacity>
            </View>
            {kotLoading ? (
              <ActivityIndicator size="small" color="#0d9488" />
            ) : (
              <ScrollView style={{ maxHeight: 420 }}>
                {kotOrders.map((k: any) => (
                  <View key={String(k.id)} style={styles.kotRow}>
                    <Text style={styles.kotTitle}>{k.orderNumber ?? k.order_number ?? k.id}</Text>
                    <Text style={styles.kotSub}>{(k.items?.length ?? k.orderList?.length ?? 0)} items</Text>
                    <Text style={styles.kotSub}>Total: {fmt(k.finalAmount ?? k.final_amount ?? 0)}</Text>
                  </View>
                ))}
                {!kotOrders.length && <Text style={styles.addonEmpty}>No running KOTs</Text>}
              </ScrollView>
            )}
          </BlurView>
        </View>
      </Modal>

      <Modal visible={showOrderLookupModal} transparent animationType="fade" onRequestClose={() => setShowOrderLookupModal(false)}>
        <View style={styles.addonModalBackdrop}>
          <BlurView intensity={80} tint="light" style={styles.addonModalCard}>
            <Text style={styles.addonModalTitle}>{orderLookupMode === 'edit' ? 'Edit order' : 'Return order'}</Text>
            <TextInput
              style={styles.orderLookupInput}
              placeholder="Enter order number"
              placeholderTextColor="#94a3b8"
              value={orderLookupValue}
              onChangeText={setOrderLookupValue}
            />
            <View style={styles.addonActions}>
              <TouchableOpacity style={styles.addonCancelBtn} onPress={() => setShowOrderLookupModal(false)}>
                <Text style={styles.addonCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addonApplyBtn} onPress={handleOrderLookupSubmit}>
                <Text style={styles.addonApplyTxt}>Save</Text>
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      </Modal>

      {/* Toast */}
      {!!toast && (
        <Animated.View
          style={[
            styles.toast,
            {
              opacity: toastAnim,
              transform: [
                {
                  translateY: toastAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [40, 0],
                  }),
                },
                {
                  scale: toastAnim.interpolate({
                    inputRange: [0, 0.6, 1],
                    outputRange: [0.9, 1.04, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={styles.toastText}>{toast}</Text>
        </Animated.View>
      )}

      <Modal visible={showAddOnPicker} transparent animationType="fade" onRequestClose={() => setShowAddOnPicker(false)}>
        <View style={styles.addonModalBackdrop}>
          <BlurView intensity={80} tint="light" style={styles.addonModalCard}>
            <Text style={styles.addonModalTitle}>Add-ons</Text>
            {addonsLoading ? (
              <ActivityIndicator size="small" color="#0d9488" />
            ) : addonChoices.length === 0 ? (
              <Text style={styles.addonEmpty}>No add-ons found</Text>
            ) : (
              <ScrollView style={{ maxHeight: 280 }}>
                {addonChoices.map((a, idx) => (
                  <View key={`${a.addon_id}-${idx}`} style={styles.addonRow}>
                    <TouchableOpacity
                      style={[styles.addonCheck, a.is_selected && styles.addonCheckActive]}
                      onPress={() => {
                        setAddonChoices((prev) => prev.map((x, i) => i === idx ? { ...x, is_selected: !x.is_selected } : x));
                      }}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.addonName}>{a.addon_name}</Text>
                      <Text style={styles.addonPrice}>{fmt(a.price)}</Text>
                    </View>
                    <View style={styles.addonQtyWrap}>
                      <TouchableOpacity style={styles.addonQtyBtn} onPress={() => setAddonChoices((prev) => prev.map((x, i) => i === idx ? { ...x, quantity: Math.max(1, Number(x.quantity ?? 1) - 1) } : x))}>
                        <Minus size={12} color="#1a5e52" />
                      </TouchableOpacity>
                      <Text style={styles.addonQtyText}>{Number(a.quantity ?? 1)}</Text>
                      <TouchableOpacity style={styles.addonQtyBtn} onPress={() => setAddonChoices((prev) => prev.map((x, i) => i === idx ? { ...x, quantity: Number(x.quantity ?? 1) + 1 } : x))}>
                        <Plus size={12} color="#1a5e52" />
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
            <View style={styles.addonActions}>
              <TouchableOpacity style={styles.addonCancelBtn} onPress={() => setShowAddOnPicker(false)}>
                <Text style={styles.addonCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.addonApplyBtn} onPress={applyAddOnsToCart}>
                <Text style={styles.addonApplyTxt}>Apply</Text>
              </TouchableOpacity>
            </View>
          </BlurView>
        </View>
      </Modal>
    </View>
  );
}

/* ── Right Panel ──────────────────────────────────────────────── */
function RightPanel({
  rightWidth,
  customerPhone, setCustomerPhone, customerName, setCustomerName, orderNote, setOrderNote,
  cart, discount, setDiscount, subtotal, total,
  selectedPayment, setSelectedPayment, paymentMethods,
  selectedOtherPaymentMethod, setShowPaymentMethodPicker,
  addToCart, increaseQty, decreaseQty, removeFromCart, placing, handlePlaceOrder, openAddOnPicker,
  onPrintKot, onPrintInvoice,
  inline = false,
}: any) {
  const [customerOpen, setCustomerOpen] = useState(true);
  return (
    <View style={[rpStyles.panel, rightWidth ? { width: rightWidth } : null, inline && rpStyles.panelInline]}>
      {/* Customer Header */}
      <TouchableOpacity style={rpStyles.customerHeader} onPress={() => setCustomerOpen(!customerOpen)}>
        <View style={rpStyles.customerHeaderLeft}>
          <Users size={20} color="#1a5e52" />
          <Text style={rpStyles.customerHeaderText}>Enter customer detail</Text>
        </View>
        <ChevronDown size={20} color="#1a5e52" style={{ transform: [{ rotate: customerOpen ? '180deg' : '0deg' }] }} />
      </TouchableOpacity>

      {customerOpen && (
        <View style={rpStyles.customerBody}>
          <View style={rpStyles.inputWrapper}>
             <View style={rpStyles.inputIconArea}>
                <Text style={{ fontSize: 18 }}>📞</Text>
             </View>
             <TextInput 
               style={rpStyles.inputField} 
               placeholder="Customer number..." 
               placeholderTextColor="#94a3b8"
               value={customerPhone}
               onChangeText={setCustomerPhone}
               keyboardType="phone-pad"
             />
             <ChevronDown size={18} color="#94a3b8" />
          </View>
          <View style={rpStyles.inputWrapper}>
             <View style={rpStyles.inputIconArea}>
                <Text style={{ fontSize: 18 }}>👤</Text>
             </View>
             <TextInput 
               style={rpStyles.inputField} 
               placeholder="Customer name..." 
               placeholderTextColor="#94a3b8"
               value={customerName}
               onChangeText={setCustomerName}
             />
          </View>
          <View style={[rpStyles.inputWrapper, rpStyles.noteInputWrap]}>
            <TextInput
              style={[rpStyles.inputField, rpStyles.noteInput]}
              placeholder="Order note..."
              placeholderTextColor="#94a3b8"
              value={orderNote}
              onChangeText={setOrderNote}
              multiline
            />
          </View>
        </View>
      )}

      {/* Ordered Items */}
      <View style={rpStyles.itemsSection}>
        <Text style={rpStyles.sectionTitle}>Ordered Items</Text>
        <ScrollView style={rpStyles.itemsScroll} showsVerticalScrollIndicator={false}>
          {cart.length === 0 ? (
            <Text style={rpStyles.emptyItems}>No items added yet</Text>
          ) : (
            cart.map((c: any) => (
              <View key={c.cartKey} style={rpStyles.itemRow}>
                <View style={{ flex: 1 }}>
                  <Text style={rpStyles.itemRowName} numberOfLines={1}>{c.name}</Text>
                  {(c.type === 'menu' || c.type === 'product') && (
                    <TouchableOpacity onPress={() => openAddOnPicker(c)}>
                      <Text style={rpStyles.itemAddAction}>Add-ons</Text>
                    </TouchableOpacity>
                  )}
                  {(c.addons?.length ?? 0) > 0 && (
                    <Text style={rpStyles.itemAddonsText} numberOfLines={1}>+ {c.addons.length} add-on(s)</Text>
                  )}
                </View>
                <View style={rpStyles.itemRowQty}>
                   <TouchableOpacity style={rpStyles.qtyBtn} onPress={() => decreaseQty(c.cartKey)}>
                     <Minus size={12} color="#1a5e52" />
                   </TouchableOpacity>
                   <Text style={rpStyles.qtyNum}>{c.qty}</Text>
                   <TouchableOpacity style={rpStyles.qtyBtn} onPress={() => c.type === 'half' ? increaseQty(c.cartKey) : addToCart(c.originalItem)}>
                     <Plus size={12} color="#1a5e52" />
                   </TouchableOpacity>
                </View>
                <Text style={rpStyles.itemRowPrice}>{fmt(c.price * c.qty)}</Text>
              </View>
            ))
          )}
        </ScrollView>
      </View>

      {/* Totals */}
      <View style={rpStyles.totalsSection}>
        <View style={rpStyles.totalItem}>
          <Text style={rpStyles.totalLabel}>Subtotal</Text>
          <Text style={rpStyles.totalValue}>{fmt(subtotal)}</Text>
        </View>
        <View style={rpStyles.totalItem}>
          <Text style={rpStyles.totalLabel}>Discount%</Text>
          <View style={rpStyles.discountRow}>
            <TextInput 
              style={rpStyles.discountInput} 
              value={discount} 
              onChangeText={setDiscount} 
              keyboardType="numeric"
            />
            <Text style={rpStyles.discountPercent}>%</Text>
          </View>
        </View>
        <View style={rpStyles.dashedDivider} />
        <View style={rpStyles.totalItem}>
          <Text style={rpStyles.totalLabelBig}>Total</Text>
          <Text style={rpStyles.totalValueBig}>{fmt(total)}</Text>
        </View>
        <View style={rpStyles.dashedDivider} />
      </View>

      {/* Payment Type */}
      <View style={rpStyles.paymentSection}>
        <Text style={rpStyles.sectionTitle}>Payment Type</Text>
        <View style={rpStyles.paymentGrid}>
           <TouchableOpacity 
             style={[rpStyles.payOption, selectedPayment === 'cash' && rpStyles.payOptionActive]}
             onPress={() => setSelectedPayment('cash')}
           >
              <View style={rpStyles.payIconBox}>
                 <Banknote size={24} color={selectedPayment === 'cash' ? '#0d9488' : '#64748b'} />
              </View>
              <Text style={[rpStyles.payLabel, selectedPayment === 'cash' && rpStyles.payLabelActive]}>Cash</Text>
           </TouchableOpacity>
           <TouchableOpacity 
             style={[rpStyles.payOption, selectedPayment === 'card' && rpStyles.payOptionActive]}
             onPress={() => setSelectedPayment('card')}
           >
              <View style={rpStyles.payIconBox}>
                 <CreditCard size={24} color={selectedPayment === 'card' ? '#0d9488' : '#64748b'} />
              </View>
              <Text style={[rpStyles.payLabel, selectedPayment === 'card' && rpStyles.payLabelActive]}>Card</Text>
           </TouchableOpacity>
           <TouchableOpacity 
             style={[rpStyles.payOption, selectedPayment === 'other' && rpStyles.payOptionActive]}
             onPress={() => { setSelectedPayment('other'); setShowPaymentMethodPicker(true); }}
           >
              <View style={rpStyles.payIconBox}>
                 <MoreHorizontal size={24} color={selectedPayment === 'other' ? '#0d9488' : '#64748b'} />
              </View>
              <Text style={[rpStyles.payLabel, selectedPayment === 'other' && rpStyles.payLabelActive]}>Other</Text>
              {selectedOtherPaymentMethod?.name ? (
               <Text style={rpStyles.paySubLabel} numberOfLines={1}>{selectedOtherPaymentMethod.name}</Text>
              ) : null}
           </TouchableOpacity>
        </View>
      </View>

      {/* Actions */}
      <View style={rpStyles.actionsRow}>
         <TouchableOpacity style={rpStyles.actionBtn} onPress={onPrintKot}>
           <Printer size={16} color="#0d9488" />
           <Text style={rpStyles.actionBtnText}>Print KOT</Text>
         </TouchableOpacity>
         <TouchableOpacity style={rpStyles.actionBtn} onPress={onPrintInvoice}>
           <Printer size={16} color="#0d9488" />
           <Text style={rpStyles.actionBtnText}>Print Invoice</Text>
         </TouchableOpacity>
      </View>

      <TouchableOpacity 
        style={[rpStyles.placeOrderBtn, (placing || cart.length === 0) && { opacity: 0.6 }]}
        onPress={handlePlaceOrder}
        disabled={placing || cart.length === 0}
      >
        {placing ? <ActivityIndicator color="#fff" /> : <Text style={rpStyles.placeOrderText}>Place order</Text>}
      </TouchableOpacity>
    </View>
  );
}

/* ── Picker modal ────────────────────────────────────────────── */
function PickerModal({ visible, options, selected, onSelect, onClose }: any) {
  const optionList = Array.isArray(options) ? options : [];

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.pickerBackdrop}>
        <TouchableOpacity style={StyleSheet.absoluteFillObject} activeOpacity={1} onPress={onClose} />
        <BlurView intensity={80} tint="light" style={styles.pickerModalCard}>
          <ScrollView style={styles.pickerScroll} contentContainerStyle={styles.pickerScrollContent}>
            {optionList.length ? optionList.map((opt: any) => (
              <TouchableOpacity
                key={String(opt.value)}
                style={styles.pickerOptionRow}
                onPress={() => onSelect(opt.value, opt)}
              >
                <Text style={[styles.pickerOptionText, selected === opt.value && styles.pickerOptionTextSelected]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            )) : (
              <View style={styles.pickerEmptyWrap}>
                <Text style={styles.pickerEmptyTxt}>No options found</Text>
              </View>
            )}
          </ScrollView>
        </BlurView>
      </View>
    </Modal>
  );
}

/* ── Styles ────────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  terminal: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#ffffff',
  },
  bgGlow: {
    position: 'absolute',
    width: 600,
    height: 600,
    borderRadius: 300,
    top: -100,
    right: -100,
    backgroundColor: 'rgba(13, 148, 136, 0.05)',
  },
  sidebar: {
    backgroundColor: 'rgba(245, 251, 252, 0.7)',
    borderRadius: 30,
    marginVertical: 10,
    marginLeft: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    paddingBottom: 20,
    shadowColor: '#7aa8ad',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 8,
    overflow: 'hidden',
  },
  sidebarHeader: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  sidebarLogoIconBox: {
    width: 64,
    height: 64,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0f7c74',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  sidebarLogoIcon: {
    width: 38,
    height: 38,
  },
  sidebarMenuList: {
    paddingTop: 8,
    paddingHorizontal: 10,
    paddingBottom: 14,
  },
  sidebarMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 52,
    marginHorizontal: 2,
    paddingHorizontal: 14,
    borderRadius: 18,
    gap: 12,
    marginBottom: 6,
    position: 'relative',
  },
  sidebarMenuItemActive: {
    backgroundColor: '#149b92',
    shadowColor: '#149b92',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 5,
  },
  sidebarMenuItemHover: {
    backgroundColor: 'rgba(20, 155, 146, 0.12)',
  },
  sidebarIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  sidebarIconWrapActive: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  sidebarIconWrapHover: {
    backgroundColor: 'rgba(20, 155, 146, 0.16)',
  },
  activeSidebarIndicator: {
    position: 'absolute',
    left: 0,
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  sidebarMenuText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#5a6f77',
  },
  sidebarMenuTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  sidebarMenuTextHover: {
    color: '#0f7c74',
  },
  centerWrap: { flex: 1, flexDirection: 'column', minWidth: 0 },
  contentPadding: { flex: 1, minWidth: 0, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 10, gap: 10 },
  topbar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    flexWrap: 'wrap',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.66)',
    backgroundColor: 'rgba(255,255,255,0.76)',
    shadowColor: '#18514d',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 3,
  },
  searchBox: {
    flex: 1,
    minWidth: 340,
    flexBasis: 520,
    position: 'relative',
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 44,
    gap: 8,
    borderWidth: 1,
    borderColor: '#cfd8da',
  },
  searchGlassSweep: {
    position: 'absolute',
    top: -20,
    bottom: -20,
    width: 110,
    backgroundColor: 'rgba(255,255,255,0.42)',
    transform: [{ rotate: '18deg' }],
  },
  searchInput: { flex: 1, fontSize: 14, color: '#1a2e28' },
  topbarSelect: {
    minWidth: 140,
    maxWidth: 170,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  topbarSelectLabel: { fontSize: 10, color: '#94a3b8', fontWeight: '600', marginBottom: 2 },
  topbarSelectValue: { fontSize: 14, fontWeight: '600', color: '#334155' },
  cartBtn: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: '#fff',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: '#f1f5f9',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute', top: -6, right: -6,
    width: 20, height: 20, borderRadius: 10,
    backgroundColor: '#0d9488',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#fff',
  },
  cartBadgeText: { fontSize: 10, color: '#fff', fontWeight: '800' },
  catalogHeaderCard: {
    backgroundColor: 'transparent',
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 4,
  },
  catalogHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 22, color: '#334155', fontWeight: '700' },
  sectionSubTitle: { fontSize: 13, color: '#94a3b8', fontWeight: '500', marginTop: 4 },
  popularHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 12,
  },
  popularTitleGroup: {
    flexShrink: 0,
    minWidth: 140,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  viewMoreLink: { fontSize: 13, color: '#000', fontWeight: '600' },
  filterBar: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    flexWrap: 'wrap',
    flexShrink: 1,
  },
  catBubble: {
    width: 98,
    height: 98,
    borderRadius: 49,
    backgroundColor: '#ffffff',
    borderWidth: 6,
    borderColor: '#16b3a5',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#9adfd8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
  },
  catBubbleActive: {
    backgroundColor: '#ffffff',
    borderWidth: 6,
    borderColor: '#0d9488',
  },
  catBubbleImage: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#ffffff',
  },
  catStripContent: {
    paddingTop: 6,
    paddingBottom: 2,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  catStripContentFull: {
    width: '100%',
    justifyContent: 'space-between',
    gap: 0,
  },
  catBubbleWrap: {
    width: 118,
    alignItems: 'center',
    gap: 4,
  },
  catBubbleWrapFull: {
    flex: 1,
    width: 'auto',
  },
  catBubbleText: { fontSize: 13, fontWeight: '600', color: '#64748b', textAlign: 'center' },
  catBubbleTextActive: { color: '#0d9488', fontWeight: '700' },
  halfPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#0d9488',
    backgroundColor: 'rgba(13, 148, 136, 0.08)',
  },
  halfPillActive: {
    backgroundColor: '#0d9488',
  },
  halfPillText: { fontSize: 12, fontWeight: '700', color: '#0d9488' },
  halfPillTextActive: { color: '#fff' },
  vegPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 999, borderWidth: 1, borderColor: '#2ca44e', backgroundColor: 'rgba(44, 164, 78, 0.05)',
  },
  vegPillActive: { backgroundColor: '#2ca44e' },
  vegPillText: { fontSize: 12, fontWeight: '700', color: '#2ca44e' },
  nonvegPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 999, borderWidth: 1, borderColor: '#d43a3a', backgroundColor: 'rgba(212, 58, 58, 0.05)',
  },
  nonvegPillActive: { backgroundColor: '#d43a3a' },
  nonvegPillText: { fontSize: 12, fontWeight: '700', color: '#d43a3a' },
  foodDot: { width: 8, height: 8, borderRadius: 4 },
  clearFilterBtn: { justifyContent: 'center', paddingHorizontal: 2 },
  clearFilter: { fontSize: 12, color: '#64748b', fontWeight: '600', textDecorationLine: 'underline', marginLeft: 10 },
  loadingCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 200 },
  itemsArea: {
    flex: 1,
    marginTop: 2,
    minWidth: 0,
  },
  itemsGrid: { paddingHorizontal: 6, paddingBottom: 110 },
  itemsGridRow: { gap: 0, justifyContent: 'space-between', marginBottom: 14 },
  noItems: { fontSize: 14, color: '#94a3b8', padding: 40, textAlign: 'center', width: '100%' },
  itemCardWrap: { borderRadius: 16 },
  itemImageFallback: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCard: {
    borderRadius: 16,
    marginTop: 4,
    width: 220,
    minHeight: 290,
    overflow: 'hidden',
    shadowColor: '#14847c',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 5,
  },
  itemCardBg: {
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    paddingHorizontal: 0,
    paddingBottom: 12,
    paddingTop: 0,
    minHeight: 290,
    alignItems: 'stretch',
    position: 'relative',
  },
  itemImageContainer: {
    width: '100%',
    height: 160,
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
  },
  itemImage: {
    width: '100%',
    height: '100%',
  },
  imageShimmer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 60,
    backgroundColor: 'rgba(255,255,255,0.45)',
    transform: [{ skewX: '-18deg' }],
  },
  itemDetails: {
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    flex: 1,
    paddingTop: 8,
    paddingHorizontal: 12,
    gap: 2,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#fff',
    marginTop: 0,
    textAlign: 'center',
  },
  itemPriceWrap: {
    alignItems: 'center',
    marginTop: 0,
  },
  itemStartFrom: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.7)',
  },
  itemPriceText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#fff',
    marginTop: 1,
  },
  itemMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
  },
  itemRating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemRatingStar: {
    color: '#fbbf24',
    fontSize: 11,
  },
  itemRatingText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  itemSales: {
    alignItems: 'flex-end',
    maxWidth: 80,
  },
  itemSalesCount: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  itemSalesText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 8,
  },
  itemCartBadge: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  itemCartBadgeTxt: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
  },
  // cart modal
  cartModalHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 20, paddingTop: Platform.OS === 'ios' ? 60 : 30,
    borderBottomWidth: 1, borderBottomColor: 'rgba(30,107,94,0.12)',
  },
  cartModalTitle: { fontSize: 18, fontWeight: '700', color: '#1a2e28' },
  toast: {
    position: 'absolute', bottom: 30, left: 30, right: 30,
    backgroundColor: '#1a5e52', borderRadius: 999,
    paddingVertical: 12, paddingHorizontal: 20,
    alignItems: 'center', zIndex: 999,
    shadowColor: '#1a5e52', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 8,
  },
  toastText: { fontSize: 14, fontWeight: '700', color: '#fff' },
  addonModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  addonModalCard: {
    width: '100%',
    maxWidth: 520,
    borderRadius: 16,
    overflow: 'hidden',
    padding: 16,
    backgroundColor: 'rgba(255,255,255,0.96)',
  },
  addonModalTitle: { fontSize: 18, fontWeight: '700', color: '#0f172a', marginBottom: 12 },
  addonEmpty: { fontSize: 14, color: '#64748b', textAlign: 'center', paddingVertical: 24 },
  addonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eff6f6',
  },
  addonCheck: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#8fb7b2',
    backgroundColor: '#fff',
  },
  addonCheckActive: { backgroundColor: '#0d9488', borderColor: '#0d9488' },
  addonName: { fontSize: 14, fontWeight: '600', color: '#334155' },
  addonPrice: { fontSize: 12, color: '#64748b', marginTop: 2 },
  addonQtyWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  addonQtyBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#f1fafa',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#cdebeb',
  },
  addonQtyText: { minWidth: 18, textAlign: 'center', color: '#0d9488', fontWeight: '700' },
  addonActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14 },
  addonCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#fff',
  },
  addonCancelTxt: { color: '#475569', fontWeight: '600' },
  addonApplyBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#0d9488',
  },
  addonApplyTxt: { color: '#fff', fontWeight: '700' },
  ordersTabRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 8, paddingTop: 8, paddingBottom: 4 },
  ordersTabBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#eef2f3' },
  ordersTabBtnActive: { backgroundColor: '#d5ece9' },
  ordersTabText: { color: '#475569', fontWeight: '600' },
  ordersTabTextActive: { color: '#0d9488', fontWeight: '700' },
  orderCard: {
    borderRadius: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 14,
    minHeight: 108,
    justifyContent: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 9,
    elevation: 2,
  },
  orderCardTitle: { fontSize: 15, fontWeight: '700', color: '#1f2937' },
  orderCardSub: { marginTop: 6, fontSize: 13, color: '#64748b', fontWeight: '600' },
  paymentMethodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f7',
  },
  paymentMethodName: { fontSize: 15, color: '#334155', fontWeight: '600' },
  paymentMethodCode: { fontSize: 12, color: '#64748b', marginTop: 2 },
  paymentMethodDot: { width: 16, height: 16, borderRadius: 8, borderWidth: 1.5, borderColor: '#94a3b8' },
  paymentMethodDotActive: { backgroundColor: '#0d9488', borderColor: '#0d9488' },
  kotHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kotRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#edf2f7' },
  kotTitle: { fontSize: 15, fontWeight: '700', color: '#1f2937' },
  kotSub: { fontSize: 12, color: '#64748b', marginTop: 2 },
  orderLookupInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#fff',
    marginTop: 6,
  },
  sessionModalCard: {
    width: '100%',
    maxWidth: 520,
    borderRadius: 16,
    overflow: 'hidden',
    padding: 18,
    backgroundColor: 'rgba(255,255,255,0.96)',
  },
  sessionModalTitle: { fontSize: 20, fontWeight: '800', color: '#0f172a', marginBottom: 16 },
  sessionFieldLabel: { fontSize: 13, color: '#475569', fontWeight: '700', marginBottom: 8, marginTop: 4 },
  sessionPickerBtn: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    flexDirection: 'row',
    marginBottom: 12,
  },
  sessionPickerTxt: { fontSize: 14, fontWeight: '600', color: '#0f172a' },
  sessionAmountInput: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0f172a',
    backgroundColor: '#fff',
  },
  sessionModalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16 },
  sessionCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    backgroundColor: '#fff',
  },
  sessionCancelTxt: { color: '#475569', fontWeight: '700' },
  sessionApplyBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#0d9488',
    minWidth: 130,
    alignItems: 'center',
  },
  sessionApplyTxt: { color: '#fff', fontWeight: '800' },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  pickerModalCard: {
    borderRadius: 16,
    overflow: 'hidden',
    minWidth: 220,
    maxWidth: 480,
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.95)',
  },
  pickerScroll: {
    maxHeight: 320,
  },
  pickerScrollContent: {
    paddingVertical: 4,
  },
  pickerOptionRow: {
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#edf2f7',
  },
  pickerOptionText: {
    fontSize: 15,
    color: '#1a2e28',
    fontWeight: '500',
  },
  pickerOptionTextSelected: {
    color: '#1a5e52',
    fontWeight: '700',
  },
  pickerEmptyWrap: {
    paddingVertical: 22,
    paddingHorizontal: 16,
  },
  pickerEmptyTxt: {
    textAlign: 'center',
    color: '#64748b',
    fontSize: 14,
    fontWeight: '600',
  },
});

const rpStyles = StyleSheet.create({
  panel: { flex: 0, flexShrink: 0, borderLeftWidth: 1, borderLeftColor: '#f1f5f9', backgroundColor: '#fff', padding: 18, shadowColor: '#0f172a', shadowOffset: { width: -6, height: 0 }, shadowOpacity: 0.04, shadowRadius: 16, elevation: 3 },
  panelInline: { flex: 1, borderLeftWidth: 0 },
  customerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  customerHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  customerHeaderText: { fontSize: 16, fontWeight: '600', color: '#1a5e52' },
  customerBody: { paddingVertical: 16, gap: 12 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1fafa',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#cdebeb',
    paddingHorizontal: 12,
    height: 52,
  },
  inputIconArea: { marginRight: 10 },
  inputField: { flex: 1, fontSize: 15, color: '#334155', fontWeight: '500' },
  noteInputWrap: {
    height: 78,
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  noteInput: {
    textAlignVertical: 'top',
    paddingTop: 2,
  },
  itemsSection: { marginTop: 8, minHeight: 130, maxHeight: 250 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#334155', marginBottom: 16 },
  itemsScroll: { maxHeight: 220 },
  emptyItems: { fontSize: 14, color: '#94a3b8', textAlign: 'center', paddingVertical: 40 },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f8fafc', gap: 10 },
  itemRowName: { flex: 1, fontSize: 14, fontWeight: '600', color: '#334155' },
  itemAddAction: { fontSize: 11, color: '#0d9488', marginTop: 2, fontWeight: '700' },
  itemAddonsText: { fontSize: 11, color: '#0d9488', marginTop: 2, fontWeight: '600' },
  itemRowQty: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: '#f1fafa', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#cdebeb' },
  qtyNum: { fontSize: 14, fontWeight: '700', color: '#0d9488', minWidth: 20, textAlign: 'center' },
  itemRowPrice: { fontSize: 14, fontWeight: '700', color: '#334155', minWidth: 80, textAlign: 'right' },
  totalsSection: { paddingVertical: 16, gap: 8 },
  totalItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 14, color: '#64748b', fontWeight: '500' },
  totalValue: { fontSize: 14, fontWeight: '600', color: '#334155' },
  totalLabelBig: { fontSize: 18, fontWeight: '700', color: '#1e293b' },
  totalValueBig: { fontSize: 18, fontWeight: '800', color: '#0d9488' },
  discountRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#64748b' },
  discountInput: { fontSize: 14, fontWeight: '600', color: '#334155', width: 30, textAlign: 'right' },
  discountPercent: { fontSize: 14, color: '#64748b' },
  dashedDivider: { borderTopWidth: 1, borderStyle: 'dashed', borderColor: '#cbd5e1', marginVertical: 8 },
  paymentSection: { marginBottom: 20 },
  paymentGrid: { flexDirection: 'row', gap: 12 },
  payOption: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#f1f5f9',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  payOptionActive: { borderColor: '#0d9488', backgroundColor: '#f0f9f9' },
  payIconBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#f8fafc', alignItems: 'center', justifyContent: 'center' },
  payLabel: { fontSize: 13, fontWeight: '600', color: '#64748b' },
  payLabelActive: { color: '#0d9488' },
  paySubLabel: { fontSize: 11, color: '#0d9488', marginTop: 4, fontWeight: '600' },
  actionsRow: { flexDirection: 'row', justifyContent: 'center', gap: 30, marginBottom: 20 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionBtnText: { fontSize: 14, fontWeight: '700', color: '#0d9488' },
  placeOrderBtn: {
    height: 56,
    borderRadius: 16,
    backgroundColor: '#1a2e28',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1a2e28',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  placeOrderText: { fontSize: 17, fontWeight: '800', color: '#fff', letterSpacing: 0.5 },
});
