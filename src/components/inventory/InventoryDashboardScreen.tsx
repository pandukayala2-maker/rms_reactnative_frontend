import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { apiService } from '../../services/api.service';
import { GlassContainer } from '../ui/GlassContainer';

type TopProduct = {
  menu_id?: string | number;
  totalSold?: number | string;
  menu?: { name?: string };
};

type MonthSale = {
  month: string;
  totalSales: number;
};

const numberVal = (v: unknown) => {
  const n = Number(v || 0);
  return Number.isFinite(n) ? n : 0;
};

const currencyVal = (v: unknown) => `${numberVal(v).toFixed(3)} د.ك`;

const YEARS = [2024, 2025, 2026, 2027, 2028];

export default function InventoryDashboardScreen() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [todayTotalSales, setTodayTotalSales] = useState(0);
  const [totalProducts, setTotalProducts] = useState(0);
  const [monthlySales, setMonthlySales] = useState<MonthSale[]>([]);

  const loadDashboard = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');

    try {
      const [topRes, monthlyRes] = await Promise.all([
        apiService.get('/inventory/dashboard'),
        apiService.get('/inventory/dashboard/monthly-sale', { params: { year } }),
      ]);

      const topData = topRes?.data || {};
      const monthlyData = monthlyRes?.data || {};

      setTopProducts(Array.isArray(topData?.topProducts) ? topData.topProducts : []);
      setTodayTotalSales(numberVal(topData?.todayTotalSales));
      setTotalProducts(numberVal(topData?.totalProducts));
      setMonthlySales(Array.isArray(monthlyData?.monthlySales) ? monthlyData.monthlySales : []);
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || 'Failed to load inventory dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [year]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const maxMonthly = useMemo(
    () => monthlySales.reduce((max, item) => Math.max(max, numberVal(item.totalSales)), 0) || 1,
    [monthlySales],
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard(true);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2b6f6d" />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={['#d7ebef', '#b5dbe0', '#dff2f5']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.bubbleA} />
      <View style={styles.bubbleB} />

      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {!!error && <Text style={styles.error}>{error}</Text>}

        <View style={styles.rowTop}>
          <GlassContainer style={[styles.card, styles.topSellingCard]} intensity={42}>
            <Text style={styles.cardTitle}>Top selling products</Text>
            {topProducts.slice(0, 6).map((item, idx) => (
              <View key={`${item.menu_id || idx}`} style={styles.productRow}>
                <View style={styles.rankWrap}>
                  <Text style={styles.rankText}>{idx + 1}</Text>
                </View>
                <Text style={styles.productName}>{item.menu?.name || 'Unknown item'}</Text>
                <Text style={styles.qtyText}>Quantity : {numberVal(item.totalSold)}</Text>
              </View>
            ))}

            {!topProducts.length && <Text style={styles.empty}>No sales data found.</Text>}
          </GlassContainer>

          <View style={styles.statColumn}>
            <GlassContainer style={styles.statCard} intensity={40}>
              <Text style={styles.statLabel}>Todays Total Sale</Text>
              <Text style={styles.statValue}>{currencyVal(todayTotalSales)}</Text>
            </GlassContainer>
            <GlassContainer style={styles.statCard} intensity={40}>
              <Text style={styles.statLabel}>Total Menu</Text>
              <Text style={styles.statValue}>{totalProducts}</Text>
            </GlassContainer>
          </View>
        </View>

        <View style={styles.yearRow}>
          <Text style={styles.sectionTitle}>Monthly sale</Text>
          <View style={styles.yearPicker}>
            {YEARS.map((y) => (
              <TouchableOpacity
                key={y}
                style={[styles.yearChip, y === year ? styles.yearChipActive : undefined]}
                onPress={() => setYear(y)}
              >
                <Text style={[styles.yearChipText, y === year ? styles.yearChipTextActive : undefined]}>{y}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <GlassContainer style={[styles.card, styles.monthlyCard]} intensity={40}>
          <View style={styles.barsWrap}>
            {monthlySales.map((month) => {
              const amount = numberVal(month.totalSales);
              const h = Math.max(16, (amount / maxMonthly) * 180);
              return (
                <View key={month.month} style={styles.barItem}>
                  <View style={styles.barTrack}>
                    <LinearGradient
                      colors={['#47b7b2', '#1f7e83']}
                      start={{ x: 0.5, y: 0 }}
                      end={{ x: 0.5, y: 1 }}
                      style={[styles.barFill, { height: h }]}
                    />
                  </View>
                  <Text style={styles.monthLabel}>{month.month}</Text>
                </View>
              );
            })}
          </View>
        </GlassContainer>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  bubbleA: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    top: -40,
    right: -50,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  bubbleB: {
    position: 'absolute',
    width: 320,
    height: 320,
    borderRadius: 160,
    left: -120,
    bottom: -120,
    backgroundColor: 'rgba(83, 175, 179, 0.16)',
  },
  screen: {
    flex: 1,
  },
  content: {
    padding: 8,
    paddingBottom: 28,
    gap: 14,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  error: {
    color: '#cc3d3d',
    fontSize: 14,
    marginBottom: 8,
  },
  rowTop: {
    flexDirection: 'row',
    gap: 14,
    flexWrap: 'wrap',
  },
  card: {
    borderRadius: 8,
  },
  topSellingCard: {
    flex: 1,
    minWidth: 320,
  },
  cardTitle: {
    fontSize: 30,
    color: '#2f3133',
    fontWeight: '700',
    marginBottom: 8,
  },
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    paddingVertical: 8,
    gap: 12,
  },
  rankWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#5f9f9d',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rankText: {
    fontSize: 12,
    color: '#3a6664',
    fontWeight: '700',
  },
  productName: {
    flex: 1,
    color: '#2d2f31',
    fontSize: 18,
    fontWeight: '600',
  },
  qtyText: {
    color: '#8a8f96',
    fontSize: 18,
    fontWeight: '700',
  },
  empty: {
    color: '#7b8086',
    fontSize: 13,
    paddingVertical: 8,
  },
  statColumn: {
    width: 300,
    gap: 14,
  },
  statCard: {
    minHeight: 140,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statLabel: {
    color: '#2f6c6a',
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  statValue: {
    color: '#2d3135',
    fontSize: 28,
    fontWeight: '800',
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    flexWrap: 'wrap',
  },
  sectionTitle: {
    fontSize: 32,
    color: '#2e3032',
    fontWeight: '700',
  },
  yearPicker: {
    flexDirection: 'row',
    backgroundColor: 'rgba(228, 236, 239, 0.9)',
    borderRadius: 18,
    padding: 4,
    gap: 6,
  },
  yearChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  yearChipActive: {
    backgroundColor: '#bfc6ce',
  },
  yearChipText: {
    color: '#545a61',
    fontSize: 12,
    fontWeight: '600',
  },
  yearChipTextActive: {
    color: '#2f3135',
  },
  monthlyCard: {
    minHeight: 300,
  },
  barsWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  barItem: {
    flex: 1,
    alignItems: 'center',
    minWidth: 48,
  },
  barTrack: {
    width: 20,
    height: 190,
    borderRadius: 10,
    backgroundColor: '#d7d7db',
    justifyContent: 'flex-end',
    overflow: 'hidden',
    marginBottom: 10,
  },
  barFill: {
    width: '100%',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  monthLabel: {
    color: '#787d83',
    fontSize: 12,
  },
});
