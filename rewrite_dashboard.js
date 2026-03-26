const fs = require('fs');

const filepath = 'c:\\projects\\New folder\\rms_reactnative_frontend\\app\\(panel)\\dashboard.tsx';
let content = fs.readFileSync(filepath, 'utf8');

// 1. We need to replace the imports: add BlurView and Platform
const imports_fix = "import { BlurView } from 'expo-blur';\nimport { LinearGradient } from 'expo-linear-gradient';";
content = content.replace("import { LinearGradient } from 'expo-linear-gradient';", imports_fix);
content = content.replace("import {\n  View,\n  Text,\n  StyleSheet,\n  ScrollView,\n  Dimensions,\n  TouchableOpacity,\n  ActivityIndicator,\n  RefreshControl,\n  Modal,\n  TextInput,\n} from 'react-native';",
  "import {\n  View,\n  Text,\n  StyleSheet,\n  ScrollView,\n  Dimensions,\n  TouchableOpacity,\n  ActivityIndicator,\n  RefreshControl,\n  Modal,\n  TextInput,\n  Platform\n} from 'react-native';");

// 2. Replace global CHART_W with responsive getters
content = content.replace("const CHART_W = SCREEN_W - 48;", `
const getChartWidth = (isFull = false) => {
  if (SCREEN_W > 1024) return isFull ? SCREEN_W - 80 : (SCREEN_W - 100) / 3;
  if (SCREEN_W > 768) return isFull ? SCREEN_W - 60 : (SCREEN_W - 80) / 2;
  return SCREEN_W - 40;
};
`);

// 3. Update BarChartSVG to take width as prop
content = content.replace("const BarChartSVG: React.FC<{ data: BarItem[]; color: string; color2: string }> = ({ data, color, color2 }) => {",
  "const BarChartSVG: React.FC<{ data: BarItem[]; color: string; color2: string; chartWidth: number }> = ({ data, color, color2, chartWidth }) => {");
content = content.replace("const itemW = Math.max(BAR_W + 24, (CHART_W - PAD_L) / Math.max(data.length, 1));",
  "const itemW = Math.max(BAR_W + 24, (chartWidth - PAD_L) / Math.max(data.length, 1));");
content = content.replace("const svgW = Math.max(CHART_W, data.length * itemW + PAD_L + 16);",
  "const svgW = Math.max(chartWidth, data.length * itemW + PAD_L + 16);");

// 4. Update LineChartSVG to take width as prop
content = content.replace("const LineChartSVG: React.FC<{ data: LinePoint[]; color: string }> = ({ data, color }) => {",
  "const LineChartSVG: React.FC<{ data: LinePoint[]; color: string; chartWidth: number }> = ({ data, color, chartWidth }) => {");
content = content.replace("const stepX = (CHART_W - PAD * 2) / (data.length - 1);",
  "const stepX = (chartWidth - PAD * 2) / (data.length - 1);");
content = content.replace("<Svg width={CHART_W} height={CHART_H + 22}>", "<Svg width={chartWidth} height={CHART_H + 22}>");
content = content.replace("x2={CHART_W - PAD}", "x2={chartWidth - PAD}");

// 5. Update StatsCard
content = content.replace(`const StatCard: React.FC<StatCardProps> = ({ title, value, tone, icon }) => {
  const [g1, g2] = TONE_GRADIENTS[tone] ?? TONE_GRADIENTS.green;
  return (
    <LinearGradient colors={[g1, g2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.statCard}>
      <View style={styles.statCardIconWrap}>{icon}</View>
      <Text style={styles.statCardTitle}>{title}</Text>
      <Text style={styles.statCardValue} numberOfLines={1}>{value}</Text>
    </LinearGradient>
  );
};`, `const StatCard: React.FC<StatCardProps> = ({ title, value, tone, icon }) => {
  return (
    <BlurView intensity={50} tint="light" style={styles.statCard}>
      <View style={styles.statCardIconWrap}>{icon}</View>
      <Text style={styles.statCardTitle}>{title}</Text>
      <Text style={styles.statCardValue} numberOfLines={1}>{value}</Text>
    </BlurView>
  );
};`);

// 6. Update InfoCard
content = content.replace(`const InfoCard: React.FC<InfoCardProps> = ({ title, value, color, icon }) => (
  <View style={styles.infoCard}>
    <View style={[styles.infoCardIconWrap, { backgroundColor: \`\${color}18\` }]}>{icon}</View>
    <View style={{ flex: 1 }}>
      <Text style={styles.infoCardTitle}>{title}</Text>
      <Text style={styles.infoCardValue}>{value}</Text>
    </View>
  </View>
);`, `const InfoCard: React.FC<InfoCardProps> = ({ title, value, color, icon }) => (
  <BlurView intensity={50} tint="light" style={styles.infoCard}>
    <View style={[styles.infoCardIconWrap, { backgroundColor: \`\${color}18\` }]}>{icon}</View>
    <View style={{ flex: 1 }}>
      <Text style={styles.infoCardTitle}>{title}</Text>
      <Text style={styles.infoCardValue}>{value}</Text>
    </View>
  </BlurView>
);`);

// 7. Update ChartCard
content = content.replace(`const ChartCard: React.FC<{ title: string; subtitle?: string; badge?: string; children: React.ReactNode }> = ({
  title, subtitle, badge, children,
}) => (
  <View style={styles.chartCard}>
    <View style={styles.chartCardHead}>
      <View style={{ flex: 1 }}>
        <Text style={styles.chartCardTitle}>{title}</Text>
        {subtitle ? <Text style={styles.chartCardSubtitle}>{subtitle}</Text> : null}
      </View>
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
    </View>
    {children}
  </View>
);`, `const ChartCard: React.FC<{ title: string; subtitle?: string; badge?: string; children: React.ReactNode; fullWidth?: boolean }> = ({
  title, subtitle, badge, children, fullWidth
}) => (
  <BlurView intensity={55} tint="light" style={[styles.chartCard, { width: getChartWidth(fullWidth) }]}>
    <View style={styles.chartCardHead}>
      <View style={{ flex: 1 }}>
        <Text style={styles.chartCardTitle}>{title}</Text>
        {subtitle ? <Text style={styles.chartCardSubtitle}>{subtitle}</Text> : null}
      </View>
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
    </View>
    {children}
  </BlurView>
);`);

// 8. Update return statement to include glass background wrapper and chart grid
const old_return = `  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} colors={[C.primary]} />
      }
    >
      {/* ── Top Header ─────────────────────────────────────────────────── */}
      <View style={styles.header}>`;

const new_return = `  const cw = getChartWidth();
  const cwFull = getChartWidth(true);

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#eef7f8', '#cce5e7', '#a5d3d6', '#86c2c6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFillObject} />
      <View style={styles.starryOverlay} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#245a5e" colors={['#245a5e']} />
        }
      >
        <BlurView intensity={55} tint="light" style={styles.headerGlass}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.headerTitle}>Dashboard</Text>
              <Text style={styles.headerSub}>Business overview & analytics</Text>
            </View>
            <TouchableOpacity
              style={[styles.filterBtn, hasFilter && styles.filterBtnActive]}
              onPress={() => setShowFilter(true)}
            >
              <Filter size={16} color={hasFilter ? '#fff' : '#245a5e'} />
              <Text style={[styles.filterBtnTxt, hasFilter && { color: '#fff' }]}>Filter</Text>
            </TouchableOpacity>
          </View>
        </BlurView>`;

content = content.replace(old_return, new_return);

// Remove the old header closing View section
content = content.replace(`            <Filter size={16} color={hasFilter ? '#fff' : C.primary} />
          <Text style={[styles.filterBtnTxt, hasFilter && { color: '#fff' }]}>Filter</Text>
        </TouchableOpacity>
      </View>`, "");

// Replace the welcome row and grid logic
const welcome_replace = `      {/* ── Welcome Row ────────────────────────────────────────────────── */}
      <LinearGradient colors={[C.card, C.divider]} style={styles.welcomeRow}>`;

const welcome_new = `      {/* ── Welcome Row ────────────────────────────────────────────────── */}
      <BlurView intensity={60} tint="light" style={styles.welcomeRow}>`;

content = content.replace(welcome_replace, welcome_new);
content = content.replace("</LinearGradient>", "</BlurView>");

// Replace the chart sections with the grid wrapper
const grid_old = `          {/* ── Sales Analytics ─────────────────────────────────────────── */}
          <SectionLabel
            title="Sales Analytics"
            icon={<BarChart2 size={16} color={C.primary} style={{ marginRight: 6 } as any} />}
          />
          <ChartCard title="Branch Wise Sale" subtitle={\`Currency: \${currency}\`} badge="Branches">
            <BarChartSVG data={branchData} color={C.primary} color2={C.tealLight} />
          </ChartCard>

          <ChartCard title="Top Selling Products" subtitle="Ranked by sale amount" badge="Products">
            <BarChartSVG data={productData} color={C.amber} color2={C.orange} />
          </ChartCard>

          {/* ── Revenue Trend (Line/Trading Chart) ─────────────────────── */}
          {pieData.length >= 2 && (
            <ChartCard title="Revenue Trend" subtitle="Smooth trading-style trend view" badge="Trend">
              <LineChartSVG data={pieData.map((d) => ({ label: d.label, value: d.value }))} color={C.primary} />
            </ChartCard>
          )}

          {/* ── Yearly Revenue Donut ────────────────────────────────────── */}
          <ChartCard title="Yearly Revenue Mix" subtitle="Distribution by period" badge="Pie">
            <DonutChartSVG data={pieData} />
          </ChartCard>

          {/* ── Revenue Composition Stacked Bar ─────────────────────────── */}
          <ChartCard title="Revenue Composition" subtitle={\`Proportion breakdown (\${currency})\`} badge="Mix">
            <StackedBar data={compositionData} />
          </ChartCard>

          {/* ── Cashflow Health ──────────────────────────────────────────── */}
          <ChartCard title="Cashflow Health" subtitle="Key financial ratios" badge="Ratios">
            <HealthList rows={cashflowRows} />
          </ChartCard>

          {/* ── Inventory Mix Donut ─────────────────────────────────────── */}
          <SectionLabel
            title="Operational Overview"
            icon={<Layers size={16} color={C.purple} style={{ marginRight: 6 } as any} />}
          />
          <ChartCard title="Inventory Mix" subtitle="Branches, menu, users distribution">
            <DonutChartSVG data={inventoryMixData} />
          </ChartCard>

          {/* ── Sales Concentration ─────────────────────────────────────── */}
          {concentrationRows.length > 0 && (
            <ChartCard title="Sales Concentration" subtitle="Top performer dominance" badge="Focus">
              <HealthList rows={concentrationRows} />
            </ChartCard>
          )}`;

const grid_new = `          {/* ── Sales Analytics ─────────────────────────────────────────── */}
          <SectionLabel
            title="Sales Analytics"
            icon={<BarChart2 size={18} color="#1c474a" style={{ marginRight: 8 } as any} />}
          />
          
          <View style={styles.chartGrid}>
            <ChartCard title="Branch Wise Sale" subtitle={\`Currency: \${currency}\`} badge="Branches">
              <BarChartSVG data={branchData} color="#2a8a87" color2="#86c2c6" chartWidth={cw - 36} />
            </ChartCard>

            <ChartCard title="Top Selling Products" subtitle="Ranked by sale amount" badge="Products">
              <BarChartSVG data={productData} color="#f59e0b" color2="#fcd34d" chartWidth={cw - 36} />
            </ChartCard>

            {/* ── Revenue Trend (Line/Trading Chart) ─────────────────────── */}
            {pieData.length >= 2 && (
              <ChartCard title="Revenue Trend" subtitle="Smooth trading-style trend view" badge="Trend">
                <LineChartSVG data={pieData.map((d) => ({ label: d.label, value: d.value }))} color="#245a5e" chartWidth={cw - 36} />
              </ChartCard>
            )}

            {/* ── Yearly Revenue Donut ────────────────────────────────────── */}
            <ChartCard title="Yearly Revenue Mix" subtitle="Distribution by period" badge="Pie">
              <DonutChartSVG data={pieData} />
            </ChartCard>

            {/* ── Revenue Composition Stacked Bar ─────────────────────────── */}
            <ChartCard title="Revenue Composition" subtitle={\`Proportion breakdown (\${currency})\`} badge="Mix">
              <StackedBar data={compositionData} />
            </ChartCard>

            {/* ── Cashflow Health ──────────────────────────────────────────── */}
            <ChartCard title="Cashflow Health" subtitle="Key financial ratios" badge="Ratios">
              <HealthList rows={cashflowRows} />
            </ChartCard>
          </View>

          {/* ── Inventory Mix Donut ─────────────────────────────────────── */}
          <SectionLabel
            title="Operational Overview"
            icon={<Layers size={18} color="#1c474a" style={{ marginRight: 8 } as any} />}
          />
          
          <View style={styles.chartGrid}>
            <ChartCard title="Inventory Mix" subtitle="Branches, menu, users distribution">
              <DonutChartSVG data={inventoryMixData} />
            </ChartCard>

            {/* ── Sales Concentration ─────────────────────────────────────── */}
            {concentrationRows.length > 0 && (
              <ChartCard title="Sales Concentration" subtitle="Top performer dominance" badge="Focus">
                <HealthList rows={concentrationRows} />
              </ChartCard>
            )}
          </View>`;
content = content.replace(grid_old, grid_new);

// Close the new container view
content = content.replace(`      <FilterSheet
        visible={showFilter}
        filters={filters}
        onApply={setFilters}
        onClose={() => setShowFilter(false)}
      />
    </ScrollView>`, `      <FilterSheet
        visible={showFilter}
        filters={filters}
        onApply={setFilters}
        onClose={() => setShowFilter(false)}
      />
    </ScrollView>
    </View>`);

// Update styling part!
const styles_updates = `  container: { flex: 1, borderRadius: 16, overflow: 'hidden' },
  starryOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.2)' },
  chartGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, paddingHorizontal: 20 },
  headerGlass: { borderRadius: 24, padding: 24, marginHorizontal: 20, marginTop: 20, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', overflow: 'hidden' },
  headerTop: { flexDirection: SCREEN_W > 768 ? 'row' : 'column', justifyContent: 'space-between', alignItems: SCREEN_W > 768 ? 'flex-start' : 'stretch', gap: 16 },
  headerTitle: { fontSize: 32, fontWeight: '800', color: '#13393c', letterSpacing: 0.5 },
  headerSub: { fontSize: 15, color: '#396366', marginTop: 4 },
  scroll: {
    paddingBottom: 48,
  },
  filterBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 24, borderWidth: 1.5, borderColor: '#fff', backgroundColor: 'rgba(255,255,255,0.6)' },
  filterBtnActive: { backgroundColor: '#245a5e', borderColor: '#245a5e' },
  filterBtnTxt: { fontSize: 14, fontWeight: '700', color: '#245a5e' },
  
  welcomeRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: 20, borderRadius: 20, paddingHorizontal: 20, paddingVertical: 16, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', overflow: 'hidden' },
  welcomeAvatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#245a5e', alignItems: 'center', justifyContent: 'center' },
  welcomeAvatarTxt: { fontSize: 22, fontWeight: '800', color: '#fff' },
  welcomeGreeting: { fontSize: 13, color: '#396366', fontWeight: '500' },
  welcomeName: { fontSize: 20, fontWeight: '900', color: '#113538', marginTop: 2 },
  
  welcomeRolePill: { alignSelf: 'flex-start', marginTop: 4, paddingHorizontal: 10, paddingVertical: 2, borderRadius: 10, backgroundColor: '#245a5e18' },
  welcomeRoleTxt: { fontSize: 11, fontWeight: '700', color: '#245a5e', textTransform: 'capitalize' },
  
  chipScroll: { paddingHorizontal: 20, marginBottom: 12 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 16, backgroundColor: '#e8f5f5', borderWidth: 1, borderColor: '#245a5e44' },
  chipTxt: { fontSize: 12, color: '#245a5e', fontWeight: '600' },

  loadingBox: { alignItems: 'center', paddingVertical: 60, gap: 12 },
  loadingTxt: { fontSize: 14, color: '#3d6164', fontWeight: '500' },
  errorBox: { margin: 20, padding: 20, borderRadius: 14, backgroundColor: '#fff3f3', borderWidth: 1, borderColor: '#fecaca', alignItems: 'center' },
  errorTxt: { fontSize: 14, color: '#ef4444', textAlign: 'center', fontWeight: '500' },

  sectionLabel: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 26, paddingBottom: 16 },
  sectionLabelText: { fontSize: 20, fontWeight: '800', color: '#113538', letterSpacing: -0.3 },
  
  kpiScroll: { paddingHorizontal: 20, paddingBottom: 4, gap: 12 },
  statCard: { width: 170, borderRadius: 22, padding: 18, gap: 4, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', overflow: 'hidden' },
  statCardIconWrap: { width: 44, height: 44, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  statCardTitle: { fontSize: 13, color: '#2a4d51', fontWeight: '700' },
  statCardValue: { fontSize: 18, fontWeight: '900', color: '#113538', marginTop: 4 },
  
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 20, gap: 14, marginBottom: 8 },
  infoCard: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 18, padding: 16, width: SCREEN_W > 768 ? (SCREEN_W - 54)/4 : (SCREEN_W - 54) / 2, borderWidth: 1, borderColor: 'rgba(255,255,255,0.7)', overflow: 'hidden' },
  infoCardIconWrap: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.5)' },
  infoCardTitle: { fontSize: 12, color: '#2a4d51', fontWeight: '700', marginBottom: 4 },
  infoCardValue: { fontSize: 17, fontWeight: '900', color: '#113538' },
  
  chartCard: { marginBottom: 20, borderRadius: 24, padding: 22, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.8)', overflow: 'hidden' },
  chartCardHead: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 20 },
  chartCardTitle: { fontSize: 17, fontWeight: '800', color: '#113538' },
  chartCardSubtitle: { fontSize: 13, color: '#3d6164', fontWeight: '600', marginTop: 4 },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.7)' },
  badgeText: { fontSize: 12, fontWeight: '700', color: '#1a4345' },`;

const old_styles_cut = `  scroll: {
    paddingBottom: 48,
    backgroundColor: C.bg,
  },

  // Header
  header: {
    flexDirection:    'row',
    alignItems:       'center',
    justifyContent:   'space-between',
    paddingHorizontal: 20,
    paddingTop:       18,
    paddingBottom:    14,
    backgroundColor:  C.card,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  headerTitle: {
    fontSize:    22,
    fontWeight:  '800',
    color:       C.textPri,
    letterSpacing: -0.5,
  },
  headerSub: {
    fontSize:   12,
    color:      C.textMut,
    marginTop:  2,
  },
  filterBtn: {
    flexDirection:  'row',
    alignItems:     'center',
    gap:            6,
    paddingHorizontal: 14,
    paddingVertical:    8,
    borderRadius:   20,
    borderWidth:    1.5,
    borderColor:    C.primary,
    backgroundColor: '#f0fafa',
  },
  filterBtnActive: {
    backgroundColor: C.primary,
    borderColor:     C.primary,
  },
  filterBtnTxt: {
    fontSize:   13,
    fontWeight: '600',
    color:      C.primary,
  },

  // Warning
  warningBanner: {
    marginHorizontal: 20,
    marginTop:        12,
    padding:          12,
    borderRadius:     10,
    backgroundColor:  '#fff3f3',
    borderWidth:      1,
    borderColor:      '#fecaca',
  },
  warningTxt: {
    color:      C.red,
    fontSize:   13,
    fontWeight: '600',
    textAlign:  'center',
  },

  // Welcome
  welcomeRow: {
    flexDirection:    'row',
    alignItems:       'center',
    gap:              14,
    paddingHorizontal: 20,
    paddingVertical:   16,
    marginBottom:     4,
  },
  welcomeAvatar: {
    width:          50,
    height:         50,
    borderRadius:   25,
    backgroundColor: C.primary,
    alignItems:     'center',
    justifyContent: 'center',
    shadowColor:    C.primary,
    shadowOffset:   { width: 0, height: 4 },
    shadowOpacity:  0.35,
    shadowRadius:   8,
    elevation:      6,
  },
  welcomeAvatarTxt: {
    fontSize:   22,
    fontWeight: '800',
    color:      '#fff',
  },
  welcomeGreeting: {
    fontSize: 12,
    color:    C.textMut,
  },
  welcomeName: {
    fontSize:    18,
    fontWeight:  '800',
    color:       C.textPri,
    marginTop:   1,
  },
  welcomeRolePill: {
    alignSelf:       'flex-start',
    marginTop:       4,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius:    10,
    backgroundColor: \`\${C.primary}18\`,
  },
  welcomeRoleTxt: {
    fontSize:      11,
    fontWeight:    '700',
    color:         C.primary,
    textTransform: 'capitalize',
  },

  // Filter chips
  chipScroll: {
    paddingHorizontal: 20,
    marginBottom:      12,
  },
  chip: {
    flexDirection:    'row',
    alignItems:       'center',
    gap:              5,
    paddingHorizontal: 12,
    paddingVertical:  5,
    borderRadius:     16,
    backgroundColor:  '#e8f5f5',
    borderWidth:      1,
    borderColor:      \`\${C.primary}44\`,
  },
  chipTxt: {
    fontSize:   12,
    color:      C.primary,
    fontWeight: '600',
  },

  // Loading / Error
  loadingBox: {
    alignItems:     'center',
    paddingVertical: 60,
    gap:            12,
  },
  loadingTxt: {
    fontSize:   14,
    color:      C.textMut,
    fontWeight: '500',
  },
  errorBox: {
    margin:           20,
    padding:          20,
    borderRadius:     14,
    backgroundColor:  '#fff3f3',
    borderWidth:      1,
    borderColor:      '#fecaca',
    alignItems:       'center',
  },
  errorTxt: {
    fontSize:   14,
    color:      C.red,
    textAlign:  'center',
    fontWeight: '500',
  },

  // Section Label
  sectionLabel: {
    flexDirection:    'row',
    alignItems:       'center',
    paddingHorizontal: 20,
    paddingTop:       20,
    paddingBottom:    10,
  },
  sectionLabelText: {
    fontSize:    17,
    fontWeight:  '700',
    color:       C.textPri,
    letterSpacing: -0.3,
  },

  // KPI Stat Card
  kpiScroll: {
    paddingHorizontal: 20,
    paddingBottom:     4,
    gap:               12,
  },
  statCard: {
    width:        170,
    borderRadius: 18,
    padding:      18,
    gap:          4,
    elevation:    4,
    shadowColor:  '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
  },
  statCardIconWrap: {
    width:           42,
    height:          42,
    borderRadius:    11,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    8,
  },
  statCardTitle: {
    fontSize:   12,
    color:      'rgba(255,255,255,0.82)',
    fontWeight: '500',
  },
  statCardValue: {
    fontSize:   15,
    fontWeight: '800',
    color:      '#fff',
    marginTop:  3,
  },

  // Info Grid (Inventory)
  infoGrid: {
    flexDirection:    'row',
    flexWrap:         'wrap',
    paddingHorizontal: 16,
    gap:              10,
    marginBottom:     4,
  },
  infoCard: {
    flexDirection:    'row',
    alignItems:       'center',
    gap:              12,
    backgroundColor:  C.card,
    borderRadius:     14,
    padding:          14,
    width:            (SCREEN_W - 44) / 2,
    elevation:        2,
    shadowColor:      '#000',
    shadowOffset:     { width: 0, height: 1 },
    shadowOpacity:    0.07,
    shadowRadius:     6,
    borderWidth:      1,
    borderColor:      C.border,
  },
  infoCardIconWrap: {
    width:          40,
    height:         40,
    borderRadius:   10,
    alignItems:     'center',
    justifyContent: 'center',
  },
  infoCardTitle: {
    fontSize:    11,
    color:       C.textMut,
    fontWeight:  '500',
    marginBottom: 2,
  },
  infoCardValue: {
    fontSize:   16,
    fontWeight: '800',
    color:      C.textPri,
  },

  // Chart Card
  chartCard: {
    marginHorizontal: 20,
    marginBottom:     14,
    backgroundColor:  C.card,
    borderRadius:     18,
    padding:          18,
    elevation:        2,
    shadowColor:      '#000',
    shadowOffset:     { width: 0, height: 1 },
    shadowOpacity:    0.08,
    shadowRadius:     8,
    borderWidth:      1,
    borderColor:      C.border,
  },
  chartCardHead: {
    flexDirection:  'row',
    alignItems:     'flex-start',
    marginBottom:   14,
  },
  chartCardTitle: {
    fontSize:   15,
    fontWeight: '700',
    color:      C.textPri,
  },
  chartCardSubtitle: {
    fontSize:  12,
    color:     C.textMut,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical:   3,
    borderRadius:      12,
    backgroundColor:   \`\${C.primary}15\`,
    marginLeft:        8,
  },
  badgeText: {
    fontSize:   11,
    fontWeight: '600',
    color:      C.primary,
  },`;

content = content.replace(old_styles_cut, styles_updates);

// Also fix the stack colors (health list strings etc) and donut styles
content = content.replace(/color:\s*C\.textPri,/g, "color: '#113538',");
content = content.replace(/color:\s*C\.textMut,/g, "color: '#3d6164',");
content = content.replace(/color:\s*C\.textSec,/g, "color: '#2a4d51',");

// Ensure health bar tracks are somewhat translucent
content = content.replace(/backgroundColor:\s*C\.divider,/g, "backgroundColor: 'rgba(255,255,255,0.4)',");
content = content.replace(/backgroundColor:\s*C\.card,/g, "backgroundColor: 'rgba(255,255,255,0.85)',");

// Modals can have a glass look too
content = content.replace(/backgroundColor:\s*C\.card,\s*\n\s*borderTopLeftRadius:\s*24,\s*\n\s*borderTopRightRadius:\s*24,/g,
  "backgroundColor: 'rgba(255,255,255,0.95)', borderWidth: 1, borderColor: '#fff',\nborderTopLeftRadius: 24,\nborderTopRightRadius: 24,");

fs.writeFileSync(filepath, content, 'utf8');
