import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  Animated,
  Easing,
  Platform
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, {
  Rect,
  Path,
  G,
  Line,
  Circle,
  Ellipse,
  Polygon,
  Text as SvgText,
  Defs,
  LinearGradient as SvgGrd,
  RadialGradient,
  Stop,
  Filter,
  FeGaussianBlur
} from 'react-native-svg';
import {
  TrendingUp,
  ShoppingCart,
  DollarSign,
  Package,
  MapPin,
  Users,
  Filter as FilterIcon,
  X,
  BarChart2,
  Activity,
  Layers,
} from 'lucide-react-native';
import { useAuth } from '../../src/context/AuthContext';
import dashboardService from '../../src/services/dashboard.service';

const { width: SCREEN_W } = Dimensions.get('window');

const getChartWidth = (isFull: boolean = false) => {
  if (SCREEN_W > 1024) return isFull ? SCREEN_W - 80 : (SCREEN_W - 140) / 2;
  if (SCREEN_W > 768) return isFull ? SCREEN_W - 60 : (SCREEN_W - 80) / 2;
  return SCREEN_W - 40;
};

// ─── Color Palette ────────────────────────────────────────────────────────────
const C = {
  primary:   '#0fcfc4', // Neon Cyan
  tealLight: '#2a8a87',
  mint:      '#10b981',
  amber:     '#f59e0b',
  orange:    '#f97316',
  purple:    '#b466ff', // Neon Purple
  blue:      '#3b82f6',
  indigo:    '#4f46e5',
  red:       '#ef4444',
  rose:      '#f43f5e',
  textPri:   '#153f43', 
  textSec:   '#466b6d',
  textMut:   '#5a787b',
  border:    'rgba(21, 63, 67, 0.15)',
};

const PIE_PALETTE = ['#0fcfc4', '#b466ff', '#f59e0b', '#3b82f6', '#10b981', '#f43f5e', '#f97316', '#4f46e5'];

const shadeColor = (color: string, percent: number) => {
  let R = parseInt(color.substring(1,3), 16);
  let G = parseInt(color.substring(3,5), 16);
  let B = parseInt(color.substring(5,7), 16);
  R = Math.min(255, Math.max(0, Math.round((R * (100 + percent)) / 100)));
  G = Math.min(255, Math.max(0, Math.round((G * (100 + percent)) / 100)));
  B = Math.min(255, Math.max(0, Math.round((B * (100 + percent)) / 100)));
  let RR = R.toString(16).length === 1 ? '0' + R.toString(16) : R.toString(16);
  let GG = G.toString(16).length === 1 ? '0' + G.toString(16) : G.toString(16);
  let BB = B.toString(16).length === 1 ? '0' + B.toString(16) : B.toString(16);
  return '#' + RR + GG + BB;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
const sanitize = (v: unknown): number => {
  const n = Number(v ?? 0);
  return Number.isNaN(n) || !Number.isFinite(n) || n < 0 ? 0 : n;
};
const fmtCurrency = (v: unknown, cur = 'KWD'): string => `${sanitize(v).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} ${cur}`;
const fmtCompact = (v: unknown, cur = 'KWD'): string => `${sanitize(v).toLocaleString('en-US', { notation: 'compact', maximumFractionDigits: 2 })} ${cur}`;
const fmtCount = (v: unknown): string => Number(v ?? 0).toLocaleString('en-US', { maximumFractionDigits: 0 });

type PieItem = { label: string; value: number; color: string };

const normalizeBarItems = (items: any[] = []): BarItem[] => {
  const m = new Map<string, number>();
  items.forEach((item) => {
    const label = String(item?.label || 'N/A').trim() || 'N/A';
    m.set(label, (m.get(label) || 0) + sanitize(item?.saleAmount));
  });
  return Array.from(m.entries()).map(([label, value], i) => ({ label, value, color: PIE_PALETTE[i % PIE_PALETTE.length] }));
};

const normalizePieItems = (items: any[] = []): PieItem[] => {
  const m = new Map<string, number>();
  const cm = new Map<string, string>();
  items.forEach((item, i) => {
    const label = String(item?.label || 'N/A').trim() || 'N/A';
    const value = sanitize(item?.value);
    if (value > 0) m.set(label, (m.get(label) || 0) + value);
    if (!cm.has(label)) cm.set(label, item?.color || PIE_PALETTE[i % PIE_PALETTE.length]);
  });
  return Array.from(m.entries()).map(([label, value], i) => ({ label, value, color: cm.get(label) ?? PIE_PALETTE[i % PIE_PALETTE.length] }));
};

// ─── Animated Floating Wrapper ───────────────────────────────────────────────
const FloatingView: React.FC<{ children: React.ReactNode; delay?: number; intensity?: number; style?: any }> = ({ children, delay = 0, intensity = 8, style }) => {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 3000 + Math.random() * 1000, delay, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 3000 + Math.random() * 1000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
  }, []);
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, -intensity] });
  return <Animated.View style={[style, { transform: [{ translateY }] }]}>{children}</Animated.View>;
};

// ─── SVG Ambient Volumetric Particles ───────────────────────────────────────
const VolumetricBackground = () => (
  <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
    <Svg width="100%" height="100%">
      <Defs>
        <Filter id="blurHuge"><FeGaussianBlur stdDeviation="60" /></Filter>
        <Filter id="blurMed"><FeGaussianBlur stdDeviation="30" /></Filter>
      </Defs>
      <Circle cx="10%" cy="20%" r="180" fill="#fff" opacity={0.4} filter="url(#blurHuge)" />
      <Circle cx="90%" cy="40%" r="220" fill="#fff" opacity={0.3} filter="url(#blurHuge)" />
      <Circle cx="50%" cy="80%" r="350" fill="#0fcfc4" opacity={0.1} filter="url(#blurHuge)" />
      <Circle cx="15%" cy="75%" r="60" fill="#ffffff" opacity={0.2} filter="url(#blurMed)" />
      <Circle cx="80%" cy="15%" r="80" fill="#ffffff" opacity={0.2} filter="url(#blurHuge)" />
    </Svg>
  </View>
);

// ─── Custom Floating Coin SVG ───────────────────────────────────────────────
const GoldCoin = ({ cx, cy, rx, anim, delay = 0 }: { cx: number; cy: number; rx: number; anim: Animated.Value; delay?: number }) => {
  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  const ry = rx * 0.4;
  const depth = rx * 0.25;
  return (
    <Animated.View style={{ position: 'absolute', top: cy, left: cx, transform: [{ translateY }] }}>
      <Svg width={rx*2 + 10} height={rx*3}>
        {/* Edge/Depth */}
        <Path d={`M ${5} ${ry+5} L ${5} ${ry+depth+5} A ${rx} ${ry} 0 0 0 ${rx*2+5} ${ry+depth+5} L ${rx*2+5} ${ry+5} Z`} fill="#d97706" />
        {/* Top Face */}
        <Ellipse cx={rx+5} cy={ry+5} rx={rx} ry={ry} fill="#f59e0b" />
        <Ellipse cx={rx+5} cy={ry+5} rx={rx*0.7} ry={ry*0.7} fill="#fbbf24" stroke="rgba(255,255,255,0.4)" strokeWidth={1} />
        {/* Shine */}
        <Ellipse cx={rx+5 - rx*0.3} cy={ry+5 - ry*0.3} rx={rx*0.2} ry={ry*0.1} fill="#fef3c7" />
      </Svg>
    </Animated.View>
  );
};

// ─── 3D SVG Bar Chart ─────────────────────────────────────────────────────────────
type BarItem = { label: string; value: number; color: string };

const Bar3D: React.FC<{ x: number; y: number; w: number; h: number; color: string }> = ({ x, y, w, h, color }) => {
  const depth = 20; 
  const colorTop = shadeColor(color, 40);
  const colorSide = shadeColor(color, -25);
  return (
    <G>
      <Rect x={x} y={y} width={w} height={h} fill={color} />
      <Polygon points={`${x},${y} ${x+depth},${y-depth*0.5} ${x+w+depth},${y-depth*0.5} ${x+w},${y}`} fill={colorTop} />
      <Polygon points={`${x+w},${y} ${x+w+depth},${y-depth*0.5} ${x+w+depth},${y+h-depth*0.5} ${x+w},${y+h}`} fill={colorSide} />
    </G>
  );
};

const BarChartSVG: React.FC<{ data: BarItem[]; chartWidth: number }> = ({ data, chartWidth }) => {
  if (!data.length) return <Text style={styles.noData}>No data available</Text>;
  
  const scrollRef = useRef<ScrollView>(null);
  const [isPaused, setIsPaused] = useState(false);
  const pauseTimer = useRef<any>(null);
  const scrollPos = useRef(0);
  const direction = useRef(1); // 1 = right, -1 = left

  const CHART_H = 160;
  const BAR_W = 30;
  const PAD_L = 20;
  const maxVal = data.reduce((m, d) => Math.max(m, d.value), 0) || 1;
  const itemW = Math.max(BAR_W + 40, (chartWidth - PAD_L) / Math.max(data.length, 1));
  const svgW = Math.max(chartWidth, data.length * itemW + PAD_L + 30);
  const maxScroll = Math.max(0, svgW - chartWidth);

  useEffect(() => {
    if (maxScroll <= 0) return;
    
    const interval = setInterval(() => {
      if (isPaused) return;
      
      scrollPos.current += direction.current * 0.5; // Smooth slow scroll
      
      if (scrollPos.current >= maxScroll) {
        scrollPos.current = maxScroll;
        direction.current = -1;
      } else if (scrollPos.current <= 0) {
        scrollPos.current = 0;
        direction.current = 1;
      }
      
      scrollRef.current?.scrollTo({ x: scrollPos.current, animated: false });
    }, 30); // ~33fps

    return () => clearInterval(interval);
  }, [maxScroll, isPaused]);

  const handleInteraction = () => {
    setIsPaused(true);
    if (pauseTimer.current) clearTimeout(pauseTimer.current);
    pauseTimer.current = setTimeout(() => setIsPaused(false), 3000); // Resume after 3s
  };

  return (
    <ScrollView 
      ref={scrollRef}
      horizontal 
      showsHorizontalScrollIndicator={false}
      onScrollBeginDrag={handleInteraction}
      onScroll={(e) => {
        scrollPos.current = e.nativeEvent.contentOffset.x;
      }}
      scrollEventThrottle={16}
    >
      <Svg width={svgW} height={CHART_H + 60} viewBox={`0 0 ${svgW} ${CHART_H + 60}`}>
        <Defs>
           <Filter id="neonLg"><FeGaussianBlur stdDeviation="8" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></Filter>
        </Defs>
        {[0, 0.5, 1].map((t, gi) => (
          <Line key={`gl${gi}`} x1={PAD_L} y1={CHART_H * (1 - t)} x2={svgW - 30} y2={CHART_H * (1 - t)} stroke="rgba(255, 255, 255, 0.1)" strokeWidth={1} strokeDasharray={gi > 0 ? '4,4' : '0'} />
        ))}
        {data.map((item, i) => {
          const barH = Math.max(12, (item.value / maxVal) * CHART_H);
          const x = PAD_L + i * itemW + (itemW - BAR_W) / 2;
          const y = CHART_H - barH;
          return (
            <G key={`bar${i}`}>
              <Ellipse cx={x + BAR_W / 2 + 10} cy={CHART_H + 8} rx={BAR_W * 1.2} ry={8} fill={item.color} opacity={0.2} filter="url(#neonLg)" />
              <Ellipse cx={x + BAR_W / 2 + 10} cy={CHART_H + 8} rx={BAR_W * 0.8} ry={5} fill="rgba(0,0,0,0.3)" />
              <Bar3D x={x} y={y} w={BAR_W} h={barH} color={item.color} />
            </G>
          );
        })}
        {data.map((item, i) => {
          const cx = PAD_L + i * itemW + itemW / 2;
          const label = item.label.length > 9 ? `${item.label.slice(0, 8)}…` : item.label;
          const valLabel = item.value >= 1000 ? `${(item.value / 1000).toFixed(1)}K` : fmtCount(item.value);
          const barH = Math.max(12, (item.value / maxVal) * CHART_H);
          return (
            <G key={`txt${i}`}>
              <SvgText x={cx + 5} y={CHART_H - barH - 18} textAnchor="middle" fontSize={12} fontWeight="bold" fill={C.textPri}>{valLabel}</SvgText>
              <SvgText x={cx + 10} y={CHART_H + 30} textAnchor="middle" fontSize={11} fill={C.textSec}>{label}</SvgText>
            </G>
          );
        })}
      </Svg>
    </ScrollView>
  );
};

// ─── SVG 3D Donut Chart ────────────────────────────────────────────────────────
const polarXY = (cx: number, cy: number, r: number, angleDeg: number) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
};

const buildDonutPathOrigin = (outerR: number, innerR: number, startDeg: number, endDeg: number): string => {
  const end = Math.min(endDeg, startDeg + 359.99);
  const large = end - startDeg > 180 ? 1 : 0;
  const { x: ox1, y: oy1 } = polarXY(0, 0, outerR, startDeg);
  const { x: ox2, y: oy2 } = polarXY(0, 0, outerR, end);
  const { x: ix1, y: iy1 } = polarXY(0, 0, innerR, startDeg);
  const { x: ix2, y: iy2 } = polarXY(0, 0, innerR, end);
  return [`M ${ox1} ${oy1}`, `A ${outerR} ${outerR} 0 ${large} 1 ${ox2} ${oy2}`, `L ${ix2} ${iy2}`, `A ${innerR} ${innerR} 0 ${large} 0 ${ix1} ${iy1}`, 'Z'].join(' ');
};

const Donut3DSVG: React.FC<{ data: PieItem[] }> = ({ data }) => {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!total) return <Text style={styles.noData}>No data available</Text>;
  const SIZE = 240;
  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const OUTER = (SIZE / 2) - 30;
  const INNER = OUTER - 40;

  let angle = 0;
  const slices = data.map((item) => {
    const sweep = (item.value / total) * 360;
    const start = angle;
    angle += sweep;
    return { ...item, start, end: angle };
  });

  const dominant = [...data].sort((a, b) => b.value - a.value)[0];
  const dominantPct = Math.round((dominant.value / total) * 100);

  return (
    <View style={styles.donutWrap}>
      <View style={{ position: 'relative', width: SIZE, height: SIZE }}>
        <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <Defs>
             <Filter id="baseGlow"><FeGaussianBlur stdDeviation="15" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></Filter>
          </Defs>
          <G transform={`translate(${cx}, ${cy - 10})`}>
            {/* Base glowing shadow */}
            <Ellipse cx={0} cy={30 + OUTER * 0.55} rx={OUTER + 10} ry={(OUTER + 10) * 0.55} fill={dominant.color} opacity={0.2} filter="url(#baseGlow)" />
            <Ellipse cx={0} cy={30 + OUTER * 0.55} rx={OUTER} ry={OUTER * 0.55} fill="rgba(0,0,0,0.5)" filter="url(#baseGlow)" />
            {/* Extrusion layers */}
            {Array.from({ length: 28 }).map((_, i) => (
              <G key={`d${i}`} transform={`translate(0, ${(28 - i) * 0.8}) scale(1, 0.55)`}>
                {slices.map((s) => (
                  <Path key={s.label} d={buildDonutPathOrigin(OUTER, INNER, s.start, s.end)} fill={i < 27 ? shadeColor(s.color, -30) : s.color} />
                ))}
              </G>
            ))}
          </G>
        </Svg>
        <View style={styles.donutCenter}>
          <Text style={styles.donutPct}>{dominantPct}%</Text>
          <Text style={styles.donutLabel} numberOfLines={2}>{dominant.label}</Text>
        </View>
      </View>
      <View style={styles.donutLegend}>
        {data.map((item) => {
          const pct = Math.round((item.value / total) * 100);
          return (
            <View key={`dl${item.label}`} style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: item.color, shadowColor: item.color, shadowOffset: {width:0, height:0}, shadowOpacity: 0.8, shadowRadius: 4 }]} />
              <Text style={styles.legendText}>{item.label}</Text>
              <Text style={styles.legendPct}>{pct}%</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

// ─── Understated Report Table ──────────────────────────────────────
type TableCol = { key: string; label: string; flex?: number; align?: 'left'|'center'|'right' };
const Table: React.FC<{ title: string; cols: TableCol[]; data: any[] }> = ({ title, cols, data }) => (
  <View style={styles.tableCard}>
    <Text style={styles.tableTitle}>{title}</Text>
    <View style={styles.tableHeader}>
      {cols.map((col) => (
        <Text key={col.key} style={[styles.tableHeadTxt, { flex: col.flex ?? 1, textAlign: col.align ?? 'left' }]}>{col.label}</Text>
      ))}
    </View>
    <View style={styles.tableBody}>
      {data.length === 0 ? <Text style={styles.noDataSmall}>No data available</Text> : data.map((item, i) => (
        <View key={i} style={[styles.tableRow, i % 2 === 1 && styles.tableRowAlt]}>
          {cols.map((col) => (
            <Text key={col.key} style={[styles.tableRowTxt, { flex: col.flex ?? 1, textAlign: col.align ?? 'left' }]}>{item[col.key] ?? '-'}</Text>
          ))}
        </View>
      ))}
    </View>
  </View>
);

// ─── Summary Grid (Payment/Delivery) ─────────────────────────────
const SummaryCard: React.FC<{ title: string; icon: React.ReactNode; amount: string; count: string|number; color: string }> = ({ title, icon, amount, count, color }) => (
  <View style={styles.summaryCard}>
    <View style={styles.summaryCardTop}>
      <View style={[styles.summaryIconWrap, { backgroundColor: `${color}15` }]}>{icon}</View>
      <Text style={styles.summaryCardTitle}>{title}</Text>
    </View>
    <View style={styles.summaryCardValueRow}>
       <View>
          <Text style={styles.summaryLabel}>Amount</Text>
          <Text style={styles.summaryValue}>{amount}</Text>
       </View>
       <View style={{ alignItems: 'flex-end' }}>
          <Text style={styles.summaryLabel}>Orders</Text>
          <Text style={styles.summaryValue}>{count}</Text>
       </View>
    </View>
  </View>
);

// ─── KPI Cards ─────────────────────────────────────────────────────────────────
const StatCard: React.FC<{ title: string; value: string; icon: React.ReactNode; color: string }> = ({ title, value, icon, color }) => (
  <View style={styles.kpiCardItem}>
    <View style={[styles.kpiIconWrap, { backgroundColor: `${color}15`, borderColor: `${color}40`, borderWidth: 1 }]}>{icon}</View>
    <View>
      <Text style={styles.kpiTitle}>{title}</Text>
      <Text style={styles.kpiValue} numberOfLines={1}>{value}</Text>
    </View>
  </View>
);

const InfoCard: React.FC<{ title: string; value: string; color: string; icon: React.ReactNode }> = ({ title, value, color, icon }) => (
  <View style={[styles.infoCard, { shadowColor: color, shadowOpacity: 0.15, shadowRadius: 10 }]}>
    <View style={[styles.infoCardIconWrap, { backgroundColor: `${color}25` }]}>{icon}</View>
    <View style={{ flex: 1 }}>
      <Text style={styles.infoCardTitle}>{title}</Text>
      <Text style={styles.infoCardValue}>{value}</Text>
    </View>
  </View>
);

// ─── Filter Bottom Sheet ───────────────────────────────────────────────────────
const EMPTY_FILTERS = { fromDate: '', toDate: '', branchId: '', year: '' };
type Filters = typeof EMPTY_FILTERS;
type FilterKey = keyof Filters;
const FILTER_PLACEHOLDERS: Record<FilterKey, string> = { fromDate: 'YYYY-MM-DD', toDate: 'YYYY-MM-DD', branchId: 'Branch ID', year: '2026' };
const FILTER_LABELS: Record<FilterKey, string> = { fromDate: 'From Date', toDate: 'To Date', branchId: 'Branch ID', year: 'Year' };

const FilterSheet: React.FC<{ visible: boolean; filters: Filters; onApply: (f: Filters) => void; onClose: () => void }> = ({ visible, filters, onApply, onClose }) => {
  const [draft, setDraft] = useState<Filters>(filters);
  const setField = (k: FilterKey, v: string) => setDraft((p) => ({ ...p, [k]: v }));
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
         <BlurView intensity={95} tint="light" style={styles.modalSheet}>
          <View style={styles.modalHeader}><View style={styles.modalHandle} /></View>
          <View style={styles.modalTitleRow}>
            <Text style={styles.modalTitle}>Filters</Text>
            <TouchableOpacity onPress={onClose} style={{ padding: 6 }}><X size={18} color="#153f43" /></TouchableOpacity>
          </View>
          {(Object.keys(FILTER_LABELS) as FilterKey[]).map((key) => (
            <View key={key} style={styles.filterFieldWrap}>
              <Text style={styles.filterFieldLabel}>{FILTER_LABELS[key]}</Text>
              <TextInput style={styles.filterFieldInput} value={draft[key]} onChangeText={(v) => setField(key, v)} placeholder={FILTER_PLACEHOLDERS[key]} placeholderTextColor="#5a787b" />
            </View>
          ))}
          <View style={styles.modalActions}>
             <TouchableOpacity style={styles.modalBtnClear} onPress={() => setDraft(EMPTY_FILTERS)}>
               <Text style={styles.modalBtnClearTxt}>Clear All</Text>
             </TouchableOpacity>
             <TouchableOpacity style={styles.modalBtnApplyWrap} onPress={() => { onApply(draft); onClose(); }}>
               <LinearGradient colors={['#0fcfc4', '#2a8a87']} style={styles.modalBtnApplyGrad}><Text style={styles.modalBtnApplyTxt}>Apply Filters</Text></LinearGradient>
             </TouchableOpacity>
          </View>
         </BlurView>
      </View>
    </Modal>
  );
};


// ─── Main Dashboard ────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { user, authRole, subscriptionActive } = useAuth();

  const [data, setData]           = useState<any>(null);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]         = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [filters, setFilters]     = useState<Filters>(EMPTY_FILTERS);
  const lastKeyRef = useRef('');

  // Floating animations
  const hoverAnim1 = useRef(new Animated.Value(0)).current;
  const hoverAnim2 = useRef(new Animated.Value(0)).current;

  const displayName = user?.admin?.name || user?.employee?.name || user?.email || 'User';
  const currency    = (data?.currency || 'KWD').trim() || 'KWD';

  const loadDashboard = useCallback(async (f: Filters, silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await dashboardService.getDashboard(f);
      setData(res ?? null);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load dashboard');
      setData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const key = Object.values(filters).join('|');
    if (lastKeyRef.current === key) return;
    lastKeyRef.current = key;
    loadDashboard(filters);
  }, [filters, loadDashboard]);

  useEffect(() => {
    const mkLoop = (val: Animated.Value, dur: number) => Animated.loop(
      Animated.sequence([
        Animated.timing(val, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(val, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    ).start();
    mkLoop(hoverAnim1, 4000);
    mkLoop(hoverAnim2, 5000);
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadDashboard(filters, true);
  }, [filters, loadDashboard]);

  const branchData = useMemo(() => normalizeBarItems(data?.branchPerformance?.items || []), [data]);
  const productData = useMemo(() => normalizeBarItems(data?.topProducts?.items || []), [data]);
  const pieData     = useMemo(() => normalizePieItems(data?.yearlyRevenueMix || []), [data]);

  const topBranch = [...branchData].sort((a,b)=>b.value-a.value)[0] as BarItem | undefined;
  const topProduct = [...productData].sort((a,b)=>b.value-a.value)[0] as BarItem | undefined;
  const branchTot = branchData.reduce((s,d)=>s+d.value,0);
  const prodTot = productData.reduce((s,d)=>s+d.value,0);

  const concentrationRows = useMemo((): HealthRow[] => {
    const rows: HealthRow[] = [];
    if (topBranch && branchTot > 0) rows.push({ label: `Top Branch: ${topBranch.label}`, ratio: (topBranch.value/branchTot)*100, value: fmtCompact(topBranch.value, currency), color: '#0fcfc4' });
    if (topProduct && prodTot > 0) rows.push({ label: `Top Product: ${topProduct.label}`, ratio: (topProduct.value/prodTot)*100, value: fmtCompact(topProduct.value, currency), color: '#b466ff' });
    return rows;
  }, [branchData, productData, currency]);

  // Calculate totals from branch data to ensure consistency with Flutter tables
  const calculatedTotalSale = useMemo(() => {
    return (data?.branchPerformance?.items || []).reduce((s: number, i: any) => s + (Number(i.saleAmount) || 0), 0);
  }, [data]);

  const hasFilter = Object.values(filters).some((v) => String(v).trim() !== '');
  const cw = getChartWidth();

  return (
    <View style={styles.container}>
      {/* Cinematic Deep Space Gradient */}
      <LinearGradient colors={['#84c4c9', '#5da5aa', '#a4d6d8', '#cfe9e9']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      <VolumetricBackground />

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0fcfc4" />}>
        
        {/* Floating Background Assets */}
        <GoldCoin cx={50} cy={100} rx={25} anim={hoverAnim1} delay={500} />
        <GoldCoin cx={SCREEN_W - 100} cy={300} rx={18} anim={hoverAnim2} delay={1200} />
        <GoldCoin cx={300} cy={600} rx={30} anim={hoverAnim1} delay={200} />

        {/* Global Filter Button */}
        <View style={{ alignItems: 'flex-end', paddingHorizontal: 24, paddingTop: 16, marginBottom: -10, zIndex: 10 }}>
           <TouchableOpacity style={[styles.filterBtn, hasFilter && styles.filterBtnActive]} onPress={() => setShowFilter(true)}>
              <FilterIcon size={16} color={hasFilter ? '#fff' : '#0fcfc4'} />
              <Text style={[styles.filterBtnTxt, hasFilter && { color: '#fff' }]}>Filter</Text>
           </TouchableOpacity>
        </View>

        {/* ── Top Hero Row ──────────────────────────────────────────────── */}
        <View style={styles.topHeroRow}>
          <FloatingView intensity={6} delay={0} style={[styles.glassCard, styles.welcomeCard]}>
            <View style={styles.welcomeAvatar}>
              <Text style={styles.welcomeAvatarTxt}>{displayName.charAt(0).toUpperCase()}</Text>
            </View>
            <View>
              <Text style={styles.welcomeGreeting}>Welcome back,</Text>
              <Text style={styles.welcomeName}>{displayName}</Text>
              <View style={styles.welcomeRolePill}><Text style={styles.welcomeRoleTxt}>{authRole || 'Admin'}</Text></View>
            </View>
          </FloatingView>

          <FloatingView intensity={-8} delay={500} style={[styles.glassCard, styles.kpiContainer]}>
            <StatCard title="Total Sale" value={fmtCurrency(calculatedTotalSale || data?.summary?.totalSaleAmount, currency)} icon={<TrendingUp size={22} color="#0fcfc4" />} color="#0fcfc4" />
            <View style={styles.verticalDivider} />
            <StatCard title="Purchase" value={fmtCurrency(data?.summary?.totalPurchaseAmount, currency)} icon={<ShoppingCart size={22} color="#b466ff" />} color="#b466ff" />
            <View style={styles.verticalDivider} />
            <StatCard title="Expenses" value={fmtCurrency(data?.summary?.totalExpenseAmount, currency)} icon={<DollarSign size={22} color="#f59e0b" />} color="#f59e0b" />
          </FloatingView>
        </View>

        {/* ── Active Filter Chips ────────────────────────────────────────── */}
        {hasFilter && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(Object.entries(filters) as [FilterKey, string][]).filter(([, v]) => String(v).trim() !== '').map(([key, val]) => (
                <TouchableOpacity key={key} style={styles.chip} onPress={() => setFilters((p) => ({ ...p, [key]: '' }))}>
                  <Text style={styles.chipTxt}>{FILTER_LABELS[key]}: {val}</Text>
                  <X size={11} color="#fff" />
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={[styles.chip, { backgroundColor: 'rgba(239, 68, 68, 0.2)', borderColor: '#ef4444' }]} onPress={() => setFilters(EMPTY_FILTERS)}>
                <Text style={[styles.chipTxt, { color: C.red }]}>Clear All</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        )}

        {/* ── Loading / Error ─────────────────────────────────────────────── */}
        {loading ? (
           <ActivityIndicator size="large" color="#0fcfc4" style={{ marginTop: 60 }} />
        ) : error ? (
           <Text style={styles.errorTxt}>{error}</Text>
        ) : (
          <>
            {/* ── Summary Tables Row (Branch & Monthly) ─────────────────── */}
            <View style={styles.gridRow}>
              <View style={{ flex: 1 }}>
                <Table 
                   title="Branch Summary" 
                   cols={[
                     { key: 'label', label: 'Branch', flex: 2 },
                     { key: 'orderCount', label: 'Orders', align: 'center' },
                     { key: 'saleAmount', label: 'Sales', align: 'right', flex: 1.5 },
                     { key: 'avgOrder', label: 'Avg Order', align: 'right', flex: 1.5 },
                   ]} 
                   data={(data?.branchPerformance?.items || []).map(item => ({
                     ...item,
                     saleAmount: fmtCurrency(item.saleAmount, currency),
                     avgOrder: fmtCurrency(item.avgOrderAmount, currency)
                   }))}
                />
              </View>
            </View>

            <View style={styles.gridRow}>
              <View style={{ flex: 1 }}>
                <Table 
                   title="Monthly Summary" 
                   cols={[
                     { key: 'label', label: 'Month', flex: 2 },
                     { key: 'orderCount', label: 'Orders', align: 'center' },
                     { key: 'saleAmount', label: 'Sales', align: 'right', flex: 1.5 },
                     { key: 'avgOrder', label: 'Avg Order', align: 'right', flex: 1.5 },
                   ]} 
                   data={(data?.yearlyRevenueMix || []).map(item => ({
                     ...item,
                     saleAmount: fmtCurrency(item.value, currency),
                     avgOrder: fmtCurrency(item.avgOrderAmount || 0, currency)
                   }))}
                />
              </View>
            </View>

            {/* ── Payment Methods & Delivery Partners ────────────────────── */}
            <View style={styles.sectionHeader}>
               <Text style={styles.sectionTitle}>Payment Methods Summary</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
               {(data?.paymentMethods?.items || []).map((pm, i) => (
                 <SummaryCard 
                    key={i}
                    title={pm.label}
                    amount={fmtCurrency(pm.saleAmount, currency)}
                    count={pm.orderCount}
                    color={PIE_PALETTE[i % PIE_PALETTE.length]}
                    icon={<DollarSign size={18} color="#fff" />}
                 />
               ))}
            </ScrollView>

            <View style={styles.sectionHeader}>
               <Text style={styles.sectionTitle}>Delivery Partners Summary</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalScroll}>
               {(data?.deliveryPartners?.items || []).map((dp, i) => (
                 <SummaryCard 
                    key={i}
                    title={dp.label}
                    amount={fmtCurrency(dp.saleAmount, currency)}
                    count={dp.orderCount}
                    color={PIE_PALETTE[(i + 4) % PIE_PALETTE.length]}
                    icon={<MapPin size={18} color="#fff" />}
                 />
               ))}
            </ScrollView>
          </>
        )}
      </ScrollView>
      <FilterSheet visible={showFilter} filters={filters} onApply={setFilters} onClose={() => setShowFilter(false)} />
    </View>
  );
}

// ─── StyleSheet ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, borderRadius: 16, overflow: 'hidden', backgroundColor: '#030b14' },
  scroll: { paddingBottom: 68 },
  
  filterBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, borderWidth: 1.5, borderColor: 'rgba(15, 207, 196, 0.4)', backgroundColor: 'rgba(15, 207, 196, 0.1)' },
  filterBtnActive: { backgroundColor: '#0fcfc4', borderColor: '#0fcfc4', shadowColor: '#0fcfc4', shadowOpacity: 0.6, shadowRadius: 10, elevation: 4 },
  filterBtnTxt: { fontSize: 13, fontWeight: '800', color: '#0fcfc4' },

  topHeroRow: { flexDirection: SCREEN_W > 1024 ? 'row' : 'column', paddingHorizontal: 24, gap: 24, marginBottom: 24 },
  glassCard: { 
    borderRadius: 28, 
    padding: 24, 
    borderWidth: 1.5, 
    borderColor: 'rgba(255, 255, 255, 0.6)', 
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    // Neon glow edge
    shadowColor: '#0fcfc4', 
    shadowOffset: { width: 0, height: 10 }, 
    shadowOpacity: 0.15, 
    shadowRadius: 24, 
    elevation: 8,
    // Add glass blur native (on web it translates to backdrop-filter depending on setup, Expo does its best or requires custom styling)
    backdropFilter: 'blur(20px)' 
  } as any,
  
  welcomeCard: { flex: SCREEN_W > 1024 ? 0.35 : 1, flexDirection: 'row', alignItems: 'center', gap: 16 },
  welcomeAvatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: '#0fcfc4', alignItems: 'center', justifyContent: 'center', shadowColor: '#0fcfc4', shadowOpacity: 0.6, shadowRadius: 15, shadowOffset: {width: 0, height: 0} },
  welcomeAvatarTxt: { fontSize: 24, fontWeight: '900', color: '#fff' },
  welcomeGreeting: { fontSize: 13, color: '#a7c7c9', fontWeight: '500' },
  welcomeName: { fontSize: 22, fontWeight: '900', color: '#153f43', marginTop: 2, textShadowColor: 'rgba(255,255,255,0.3)', textShadowRadius: 10 },
  welcomeRolePill: { alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10, backgroundColor: 'rgba(15, 207, 196, 0.15)', borderWidth: 1, borderColor: 'rgba(15, 207, 196, 0.4)' },
  welcomeRoleTxt: { fontSize: 11, fontWeight: '800', color: '#0fcfc4', textTransform: 'capitalize' },

  kpiContainer: { flex: SCREEN_W > 1024 ? 0.65 : 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', paddingVertical: 20 },
  verticalDivider: { width: 1.5, height: '60%', backgroundColor: 'rgba(255,255,255,0.08)' },
  kpiCardItem: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1, paddingHorizontal: 10 },
  kpiIconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  kpiTitle: { fontSize: 13, color: '#a7c7c9', fontWeight: '600' },
  kpiValue: { fontSize: 22, fontWeight: '900', color: '#153f43', marginTop: 2 },

  gridRow: { flexDirection: SCREEN_W > 1024 ? 'row' : 'column', paddingHorizontal: 24, gap: 24, marginBottom: 24 },
  cardTitle: { fontSize: 22, fontWeight: '900', color: '#153f43', letterSpacing: 0.5 },
  cardSubtitle: { fontSize: 14, color: '#6c8e91', fontWeight: '500', marginTop: 4 },

  chipScroll: { paddingHorizontal: 24, marginBottom: 16 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(15, 207, 196, 0.3)' },
  chipTxt: { fontSize: 13, color: '#153f43', fontWeight: '600' },

  donutWrap: { alignItems: 'center', gap: 16, marginTop: 24 },
  donutCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 20, alignItems: 'center', justifyContent: 'center' },
  donutPct: { fontSize: 32, fontWeight: '900', color: '#153f43', textShadowColor: 'rgba(255,255,255,0.4)', textShadowRadius: 15 },
  donutLabel: { fontSize: 11, color: '#a7c7c9', textAlign: 'center', maxWidth: 80, marginTop: 2, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  donutLegend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16, marginTop: 10 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 13, color: '#a7c7c9', fontWeight: '600' },
  legendPct: { fontSize: 13, fontWeight: '900', color: '#153f43' },

  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 24 },
  infoCard: { flex: 1, minWidth: 160, flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 20, padding: 16, backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  infoCardIconWrap: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  infoCardTitle: { fontSize: 13, color: '#a7c7c9', fontWeight: '600', marginBottom: 2 },
  infoCardValue: { fontSize: 20, fontWeight: '900', color: '#153f43' },

  healthMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  healthLabel: { fontSize: 14, color: '#153f43', fontWeight: '700' },
  healthValue: { fontSize: 14, fontWeight: '900', color: '#153f43' },
  healthTrack: { height: 12, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.4)', overflow: 'hidden' },
  healthFill: { height: 12, borderRadius: 6 },

  lastUpdated: { fontSize: 11, color: '#6c8e91', textAlign: 'center', marginTop: 28, letterSpacing: 0.5 },
  noData: { fontSize: 14, color: '#6c8e91', textAlign: 'center', marginVertical: 40 },
  noDataSmall: { fontSize: 12, color: '#6c8e91', textAlign: 'center', paddingVertical: 20 },
  errorTxt: { fontSize: 14, color: '#ef4444', textAlign: 'center', marginVertical: 40, fontWeight: '600' },

  tableCard: { backgroundColor: 'rgba(255,255,255,0.7)', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.8)' },
  tableTitle: { fontSize: 18, fontWeight: '800', color: '#153f43', marginBottom: 16 },
  tableHeader: { flexDirection: 'row', paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: 'rgba(21,63,67,0.1)' },
  tableHeadTxt: { fontSize: 12, fontWeight: '700', color: '#5a787b' },
  tableBody: { marginTop: 10 },
  tableRow: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: 'rgba(21,63,67,0.05)' },
  tableRowAlt: { backgroundColor: 'rgba(255,255,255,0.3)' },
  tableRowTxt: { fontSize: 13, color: '#153f43', fontWeight: '500' },

  sectionHeader: { paddingHorizontal: 24, marginTop: 20, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#153f43' },
  horizontalScroll: { paddingHorizontal: 24, gap: 16, paddingBottom: 20 },
  summaryCard: { width: 220, backgroundColor: 'rgba(255,255,255,0.8)', borderRadius: 20, padding: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)' },
  summaryCardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  summaryIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  summaryCardTitle: { fontSize: 14, fontWeight: '700', color: '#153f43' },
  summaryCardValueRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 11, color: '#5a787b', marginBottom: 2 },
  summaryValue: { fontSize: 15, fontWeight: '800', color: '#153f43' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 24, paddingBottom: 40, borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', backgroundColor: '#cfe9e9' },
  modalHeader: { alignItems: 'center', marginBottom: 24 },
  modalHandle: { width: 48, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)' },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 },
  modalTitle: { fontSize: 22, fontWeight: '900', color: '#153f43' },
  filterFieldWrap: { marginBottom: 20 },
  filterFieldLabel: { fontSize: 14, fontWeight: '700', color: '#466b6d', marginBottom: 8 },
  filterFieldInput: { borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(21,63,67,0.1)', paddingVertical: 14, paddingHorizontal: 18, fontSize: 15, color: '#153f43', backgroundColor: 'rgba(255,255,255,0.4)' },
  modalActions: { flexDirection: 'row', gap: 16, marginTop: 14 },
  modalBtnClear: { flex: 1, padding: 16, borderRadius: 16, alignItems: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)', backgroundColor: 'transparent' },
  modalBtnClearTxt: { fontSize: 16, fontWeight: '800', color: '#a7c7c9' },
  modalBtnApplyWrap: { flex: 2, borderRadius: 16, overflow: 'hidden' },
  modalBtnApplyGrad: { padding: 17, alignItems: 'center' },
  modalBtnApplyTxt: { fontSize: 16, fontWeight: '900', color: '#030b14' },
});
