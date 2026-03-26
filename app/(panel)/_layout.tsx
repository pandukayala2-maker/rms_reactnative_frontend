import React, { useMemo, useState, useEffect } from 'react';
import { 
  useWindowDimensions, 
  SafeAreaView, 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  TouchableOpacity, 
  ScrollView 
} from 'react-native';
import Animated, { 
  FadeInLeft, 
  FadeInRight, 
  FadeInDown, 
  useAnimatedStyle, 
  withSpring, 
} from 'react-native-reanimated';
import { router, useGlobalSearchParams, Slot } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import {
  ADMIN_MENU_ITEMS,
  DRAWER_TYPES,
  HR_MENU_ITEMS,
  INVENTORY_MENU_ITEMS,
  MENU_MENU_ITEMS,
  POS_MENU_ITEMS,
  REPORTS_MENU_ITEMS,
  SUPER_ADMIN_MENU_ITEMS,
} from '../../src/config/panel.config';
import { GlassContainer } from '../../src/components/ui/GlassContainer';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  LogOut, 
  LayoutGrid, 
  Menu as MenuIcon, 
  Landmark, 
  Building2, 
  Package, 
  Table2, 
  ShieldCheck, 
  CreditCard, 
  Users, 
  Briefcase, 
  Clock, 
  FileBarChart, 
  PieChart, 
  TrendingUp, 
  Grid3X3, 
  Layers, 
  Utensils, 
  Zap, 
  ShoppingBag, 
  Warehouse,
  PlusCircle,
  FlaskConical,
  Tag,
  Truck,
  ArrowLeftRight,
  Boxes,
  ClipboardList,
  Undo2,
  Handshake
} from 'lucide-react-native';

const NAV_ICONS: Record<string, any> = {
  dashboard: LayoutGrid,
  branch: Building2,
  storage_location: Warehouse, 
  tables: Table2,
  passcode: ShieldCheck,
  role_management: Users,
  subscription: Zap,
  payment_method: CreditCard,
  companies: Building2,
  manage_employee: Briefcase,
  department: Layers,
  designation: Grid3X3,
  shift: Clock,
  sales_summary_report: FileBarChart,
  sale_report: PieChart,
  pos_report: TrendingUp,
  purchase_report: ShoppingBag,
  expense_report: CreditCard,
  pl_report: TrendingUp,
  analytics: PieChart,
  account_type: Landmark,
  account_chart: Layers,
  voucher: CreditCard,
  ledger: FileBarChart,
  category: Utensils,
  sub_category: Layers,
  menu: Utensils,
  addon_management: PlusCircle,
  combo_offers: Zap,
  batch: ClipboardList,
  products: Package,
  pre_mix: FlaskConical,
  pricing: TrendingUp,
  package_type: Tag,
  purchase: ShoppingBag,
  purchase_return: Undo2,
  transfer_stock: ArrowLeftRight,
  vendor: Handshake,
  receive_stock: Truck,
  bulk_stock: Boxes,
  live_counter: LayoutGrid,
  product_pricing: TrendingUp,
  delivery_partner: Users,
  cashier_counter: CreditCard,
  waiter_counter: Users,
};

const ICON_GRADIENTS: readonly [string, string, ...string[]][] = [
  ['#ff758c', '#ff7eb3'], // Vibrant Pink
  ['#4facfe', '#00f2fe'], // Cyan Sky
  ['#fa709a', '#fee140'], // Sunset Vivid
  ['#00c6fb', '#005bea'], // Deep Ocean
  ['#43e97b', '#38f9d7'], // Mint Fresh
  ['#fccb90', '#d57eeb'], // Sunrise
  ['#a18cd1', '#fbc2eb'], // Purple Glass
  ['#16d9e3', '#30c7ec', '#46aef7'], // Cold Water
  ['#ff0844', '#ffb199'], // Candy Red
];

function NavButton({ item, isActive, onPress, index }: { item: any, isActive: boolean, onPress: () => void, index: number }) {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(isActive ? 1.05 : 1) }],
  }));

  const IconComp = NAV_ICONS[item.code] || Layers;
  const gradient = ICON_GRADIENTS[index % ICON_GRADIENTS.length];

  return (
    <Animated.View 
      entering={FadeInLeft.delay(index * 50).springify()}
      style={animatedStyle}
    >
      <TouchableOpacity
        style={[styles.navItem, isActive ? styles.navItemActive : undefined]}
        onPress={onPress}
        activeOpacity={0.7}
      >
        {isActive && <View style={styles.activeIndicator} />}
        
        <LinearGradient
          colors={isActive ? ['rgba(255,255,255,0.4)', 'rgba(255,255,255,0.1)'] : gradient}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={[
            styles.navIconWrap, 
            isActive ? styles.navIconWrapActive : { 
              shadowColor: gradient[0], 
              shadowOffset: { width: 0, height: 4 }, 
              shadowOpacity: 0.6, 
              shadowRadius: 8, 
              elevation: 5,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.8)'
            }
          ]}
        >
           <IconComp color={'#fff'} size={20} />
        </LinearGradient>
        
        <Text style={[styles.navLabel, isActive ? styles.navLabelActive : undefined]}>{item.name}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function PanelLayout() {
  const { authRole, logout } = useAuth();
  const params = useGlobalSearchParams();
  const { width } = useWindowDimensions();
  
  const activeModule = (params.module as string) ||
    (authRole === 'super_admin'
      ? DRAWER_TYPES.SUPERADMIN
      : authRole === 'employee'
        ? DRAWER_TYPES.EMPLOYEE
        : DRAWER_TYPES.ADMIN);

  const activeSubModule = (params.sub_module as string) || 
                          (activeModule === 'menu' ? 'category' : 
                           activeModule === 'hr' ? 'manage_employee' :
                           activeModule === 'reports' ? 'sales_summary_report' :
                           activeModule === 'pos' ? 'live_counter' : 'dashboard');

  const isTerminal = activeSubModule === 'cashier_counter' || activeSubModule === 'waiter_counter';
  const drawerItems = useMemo(() => {
    if (activeModule === DRAWER_TYPES.ADMIN) return ADMIN_MENU_ITEMS;
    if (activeModule === DRAWER_TYPES.SUPERADMIN) return SUPER_ADMIN_MENU_ITEMS;
    if (activeModule === DRAWER_TYPES.HR) return HR_MENU_ITEMS;
    if (activeModule === DRAWER_TYPES.REPORTS) return REPORTS_MENU_ITEMS;
    if (activeModule === DRAWER_TYPES.MENU) return MENU_MENU_ITEMS;
    if (activeModule === DRAWER_TYPES.INVENTORY) return INVENTORY_MENU_ITEMS;
    if (activeModule === DRAWER_TYPES.POS) return POS_MENU_ITEMS;
    return [{ name: 'Dashboard', code: 'dashboard' }];
  }, [activeModule]);

  const activeSubItem = useMemo(() => {
    return drawerItems.find(item => item.code === activeSubModule) || drawerItems[0];
  }, [drawerItems, activeSubModule]);

  const isDesktop = width > 960;
  const [isSidebarOpen, setIsSidebarOpen] = useState(isDesktop);

  useEffect(() => {
    setIsSidebarOpen(isDesktop);
  }, [isDesktop]);

  const navigateToModules = () => {
    if (authRole === 'super_admin') {
      router.replace('/(panel)?module=super_admin');
    } else {
      router.replace('/modules');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#84c4c9', '#5da5aa', '#a4d6d8', '#cfe9e9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={[styles.shell, { flexDirection: isDesktop ? 'row' : 'column' }]}>
        {/* Sidebar */}
        {(isSidebarOpen && !isTerminal) && (
          <GlassContainer 
            intensity={40} 
            tint="light" 
            style={[
               styles.sidebar, 
               { width: isDesktop ? 320 : '100%', borderRightWidth: isDesktop ? 1 : 0 },
               !isDesktop ? styles.sidebarMobile : {}
            ]}
            borderRadius={isDesktop ? 0 : 20}
          >
            <View style={styles.logoBlock}>
              <TouchableOpacity onPress={navigateToModules} style={styles.logoRow}>
                <Image source={require('../../assets/images/brand_logo_a.png')} style={styles.logoImage} />
                <Text style={styles.logoText}>RMS</Text>
              </TouchableOpacity>
              
              {/* Added: Hamburger menu toggle within the expanded sidebar */}
              <TouchableOpacity onPress={() => setIsSidebarOpen(false)} style={styles.sidebarMenuToggle}>
                <MenuIcon color="#153f43" size={24} />
              </TouchableOpacity>
            </View>

            {/* Added: showsVerticalScrollIndicator={false} to hide the scrollbar cleanly */}
            <ScrollView contentContainerStyle={styles.navScroll} showsVerticalScrollIndicator={false}>
              {drawerItems.map((item: any, index: number) => (
                <NavButton 
                  key={item.code} 
                  item={item} 
                  index={index}
                  isActive={item.code === activeSubModule}
                  onPress={() => {
                    router.setParams({ module: activeModule, sub_module: item.code });
                    if (!isDesktop) setIsSidebarOpen(false);
                  }}
                />
              ))}
            </ScrollView>
          </GlassContainer>
        )}

        {/* Main Content */}
        <View style={styles.main}>
          {/* Header */}
          {!isTerminal && (
            <GlassContainer intensity={60} tint="light" style={styles.header} borderRadius={0}>
               {/* Header Left: Burger Menu when sidebar is hidden */}
              <View style={styles.headerLeftBlock}>
                {(!isSidebarOpen) && (
                  <TouchableOpacity onPress={() => setIsSidebarOpen(true)} style={styles.iconBtn}>
                    <MenuIcon color="#153f43" size={20} />
                  </TouchableOpacity>
                )}
                {/* Removed: Duplicate Header Title. The main dashboard content handles the page title. */}
              </View>

              {/* Header Right: precise vertical alignment */}
              <View style={styles.headerRightActions}>
                <Animated.View entering={FadeInRight.delay(100).springify()} style={styles.headerGroupRight}>
                  <Image source={require('../../assets/images/brand_logo_a.png')} style={styles.headerIconLogoRight} />
                  <TouchableOpacity style={styles.iconBtn} onPress={navigateToModules}>
                    <LayoutGrid color="#153f43" size={20} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
                    <LogOut color="#153f43" size={18} />
                  </TouchableOpacity>
                </Animated.View>
              </View>
            </GlassContainer>
          )}

          {/* Content Area */}
          <View style={styles.content}>
             <Slot />
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles: any = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#eef3f7' },
  shell: { flex: 1 },
  sidebar: {
    height: '100%',
    borderColor: 'rgba(255,255,255,0.4)',
    zIndex: 10,
  },
  sidebarMobile: {
    position: 'absolute',
    top: 70,
    left: 10,
    width: 320,
    maxHeight: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  logoBlock: {
    height: 80,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.4)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoImage: { width: 44, height: 44, marginRight: 12, resizeMode: 'contain' },
  logoText: { fontSize: 26, fontWeight: '900', color: '#153f43', letterSpacing: 1 },
  sidebarMenuToggle: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  navScroll: { padding: 16 },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    marginBottom: 8,
  },
  navItemActive: { backgroundColor: '#195c5b' },
  navIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(42, 110, 112, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  navIconWrapActive: { backgroundColor: 'rgba(255,255,255,0.15)' },
  navIcon: { width: 22, height: 22, resizeMode: 'contain' },
  navLabel: { fontSize: 13, fontWeight: '800', color: '#153f43', textTransform: 'uppercase', letterSpacing: 0.8 },
  navLabelActive: { color: '#fff' },
  activeIndicator: {
    position: 'absolute',
    left: 0,
    top: '25%',
    bottom: '25%',
    width: 4,
    backgroundColor: '#fff',
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
  },
  main: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    height: 80, 
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.4)',
  },
  headerLeftBlock: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerRightActions: { 
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center', 
  },
  headerGroupRight: {
     flexDirection: 'row',
     alignItems: 'center',
     justifyContent: 'flex-end',
     gap: 16, 
  },
  headerIconLogoRight: {
    width: 32,
    height: 32,
    resizeMode: 'contain',
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: 'rgba(21, 63, 67, 0.15)',
  },
  logoutBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: 'rgba(179, 201, 218, 0.4)',
  },
  content: { flex: 1, padding: 0 },
});
