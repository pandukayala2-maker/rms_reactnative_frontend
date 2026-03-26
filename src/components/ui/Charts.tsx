import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  Animated,
  Easing,
  Platform
} from 'react-native';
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
  Filter,
  FeGaussianBlur
} from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';

const { width: SCREEN_W } = Dimensions.get('window');

// ─── Helpers ──────────────────────────────────────────────────────────────────
export const shadeColor = (color: string, percent: number) => {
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

const fmtCount = (v: unknown): string => Number(v ?? 0).toLocaleString('en-US', { maximumFractionDigits: 0 });

export type ChartItem = { label: string; value: number; color: string };

// ─── 3D SVG Bar Component ─────────────────────────────────────────────────────
const Bar3D: React.FC<{ x: number; y: number; w: number; h: number; color: string }> = ({ x, y, w, h, color }) => {
  const depth = 16; 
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

// ─── 3D Bar Chart Component ───────────────────────────────────────────────────
export const BarChart3D: React.FC<{ data: ChartItem[]; chartWidth: number; height?: number }> = ({ data, chartWidth, height = 180 }) => {
  if (!data.length) return <View style={styles.noData}><Text style={styles.noDataText}>No data available</Text></View>;
  
  const scrollRef = useRef<ScrollView>(null);
  const CHART_H = height - 60;
  const BAR_W = 24;
  const PAD_L = 20;
  const maxVal = data.reduce((m, d) => Math.max(m, d.value), 0) || 1;
  const itemW = Math.max(BAR_W + 40, (chartWidth - PAD_L) / Math.max(data.length, 1));
  const svgW = Math.max(chartWidth, data.length * itemW + PAD_L + 30);

  return (
    <ScrollView 
      ref={scrollRef}
      horizontal 
      showsHorizontalScrollIndicator={false}
      scrollEventThrottle={16}
    >
      <Svg width={svgW} height={height} viewBox={`0 0 ${svgW} ${height}`}>
        <Defs>
           <Filter id="neonLg"><FeGaussianBlur stdDeviation="6" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></Filter>
        </Defs>
        {[0, 0.5, 1].map((t, gi) => (
          <Line key={`gl${gi}`} x1={PAD_L} y1={CHART_H * (1 - t)} x2={svgW - 30} y2={CHART_H * (1 - t)} stroke="rgba(0,0,0,0.05)" strokeWidth={1} />
        ))}
        {data.map((item, i) => {
          const barH = Math.max(8, (item.value / maxVal) * CHART_H);
          const x = PAD_L + i * itemW + (itemW - BAR_W) / 2;
          const y = CHART_H - barH;
          return (
            <G key={`bar${i}`}>
              <Ellipse cx={x + BAR_W / 2 + 8} cy={CHART_H + 6} rx={BAR_W * 1.0} ry={6} fill={item.color} opacity={0.15} filter="url(#neonLg)" />
              <Bar3D x={x} y={y} w={BAR_W} h={barH} color={item.color} />
            </G>
          );
        })}
        {data.map((item, i) => {
          const cx = PAD_L + i * itemW + itemW / 2;
          const label = item.label.length > 10 ? `${item.label.slice(0, 9)}…` : item.label;
          const valLabel = item.value >= 1000 ? `${(item.value / 1000).toFixed(1)}K` : fmtCount(item.value);
          const barH = Math.max(8, (item.value / maxVal) * CHART_H);
          return (
            <G key={`txt${i}`}>
              <SvgText x={cx + 5} y={CHART_H - barH - 12} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#153f43">{valLabel}</SvgText>
              <SvgText x={cx + 5} y={CHART_H + 24} textAnchor="middle" fontSize={10} fill="#6c8e91">{label}</SvgText>
            </G>
          );
        })}
      </Svg>
    </ScrollView>
  );
};

// ─── 3D Donut Chart Component ──────────────────────────────────────────────────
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

export const DonutChart3D: React.FC<{ data: ChartItem[]; size?: number }> = ({ data, size = 200 }) => {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (!total) return <View style={styles.noData}><Text style={styles.noDataText}>No data available</Text></View>;
  
  const cx = size / 2;
  const cy = size / 2;
  const OUTER = (size / 2) - 20;
  const INNER = OUTER - 32;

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
      <View style={{ position: 'relative', width: size, height: size }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Defs>
             <Filter id="baseGlow"><FeGaussianBlur stdDeviation="10" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></Filter>
          </Defs>
          <G transform={`translate(${cx}, ${cy - 8})`}>
            {/* Base glowing shadow */}
            <Ellipse cx={0} cy={20 + OUTER * 0.55} rx={OUTER} ry={OUTER * 0.55} fill={dominant.color} opacity={0.15} filter="url(#baseGlow)" />
            {/* Extrusion layers */}
            {Array.from({ length: 20 }).map((_, i) => (
              <G key={`d${i}`} transform={`translate(0, ${(20 - i) * 0.6}) scale(1, 0.55)`}>
                {slices.map((s) => (
                  <Path key={s.label} d={buildDonutPathOrigin(OUTER, INNER, s.start, s.end)} fill={i < 19 ? shadeColor(s.color, -20) : s.color} />
                ))}
              </G>
            ))}
          </G>
        </Svg>
        <View style={styles.donutCenter}>
          <Text style={styles.donutPct}>{dominantPct}%</Text>
          <Text style={styles.donutLabel} numberOfLines={1}>{dominant.label}</Text>
        </View>
      </View>
      <View style={styles.donutLegend}>
        {data.map((item) => {
          const pct = Math.round((item.value / total) * 100);
          return (
            <View key={`dl${item.label}`} style={styles.legendRow}>
              <View style={[styles.legendDot, { backgroundColor: item.color }]} />
              <Text style={styles.legendText}>{item.label}</Text>
              <Text style={styles.legendPct}>{pct}%</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
};

// ─── Progress Bar ────────────────────────────────────────────────────────────
export const ProgressChart: React.FC<{ label: string; value: string; ratio: number; color: string }> = ({ label, value, ratio, color }) => (
  <View style={styles.progressItem}>
    <View style={styles.progressMeta}>
      <Text style={styles.progressLabel}>{label}</Text>
      <Text style={styles.progressValue}>{value}</Text>
    </View>
    <View style={styles.progressTrack}>
      <LinearGradient
        colors={[color, shadeColor(color, 30)]}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={[styles.progressFill, { width: `${Math.min(100, Math.max(2, ratio))}%` }]}
      />
    </View>
  </View>
);

// ─── Horizontal Dual Bar Chart ────────────────────────────────────────────────
export const HorizontalDualBarChart: React.FC<{
  data: { label: string; v1: number; v2: number; color1: string; color2: string; l1: string; l2: string }[];
  width: number;
}> = ({ data, width }) => {
  const PAD_L = 100;
  const CHART_W = width - PAD_L - 40;
  const BAR_H = 12;
  const GAP = 20;

  const maxV1 = Math.max(...data.map(d => d.v1), 1);
  const maxV2 = Math.max(...data.map(d => d.v2), 1);

  return (
    <View style={{ paddingVertical: 10 }}>
      {data.map((item, i) => {
        const w1 = (item.v1 / maxV1) * CHART_W;
        const w2 = (item.v2 / maxV2) * CHART_W;
        return (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: GAP }}>
            <Text style={{ width: PAD_L, fontSize: 11, fontWeight: '700', color: '#153f43' }} numberOfLines={1}>{item.label}</Text>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ height: BAR_H, width: w1, backgroundColor: item.color1, borderRadius: BAR_H/2 }} />
                <Text style={{ fontSize: 10, fontWeight: '800', color: item.color1 }}>{item.v1.toLocaleString()}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ height: BAR_H, width: w2, backgroundColor: item.color2, borderRadius: BAR_H/2, opacity: 0.6 }} />
                <Text style={{ fontSize: 10, fontWeight: '800', color: '#6c8e91' }}>{item.v2.toLocaleString()}</Text>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
};

// ─── BCG Matrix Chart (Star, Puzzle, etc) ─────────────────────────────────────
export const BCGMatrixChart: React.FC<{
  data: { label: string; value: number; color: string }[];
  width: number;
  height?: number;
}> = ({ data, width, height = 120 }) => {
  const CHART_H = height - 40;
  const maxVal = Math.max(...data.map(d => d.value), 1);
  const itemW = width / data.length;

  return (
    <View style={{ width, height, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around' }}>
      {data.map((item, i) => {
        const barH = (item.value / maxVal) * CHART_H;
        const pct = Math.round((item.value / maxVal) * 100);
        return (
          <View key={i} style={{ alignItems: 'center', width: itemW - 10 }}>
             <Text style={{ fontSize: 11, fontWeight: '900', color: '#153f43' }}>{item.value}</Text>
             <Text style={{ fontSize: 10, fontWeight: '700', color: '#6c8e91', marginBottom: 4 }}>{pct}%</Text>
             <LinearGradient
               colors={[item.color, shadeColor(item.color, -20)]}
               style={{ width: 30, height: barH, borderRadius: 6 }}
             />
             <Text style={{ fontSize: 10, fontWeight: '800', color: '#153f43', marginTop: 8 }}>{item.label}</Text>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  noData: { height: 120, alignItems: 'center', justifyContent: 'center' },
  noDataText: { fontSize: 13, color: '#999', fontStyle: 'italic' },
  donutWrap: { alignItems: 'center', gap: 12 },
  donutCenter: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 15, alignItems: 'center', justifyContent: 'center' },
  donutPct: { fontSize: 24, fontWeight: '900', color: '#153f43' },
  donutLabel: { fontSize: 9, color: '#6c8e91', fontWeight: '700', textTransform: 'uppercase' },
  donutLegend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 4 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, color: '#666', fontWeight: '600' },
  legendPct: { fontSize: 11, fontWeight: '800', color: '#333' },
  progressItem: { marginBottom: 14 },
  progressMeta: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  progressLabel: { fontSize: 12, color: '#153f43', fontWeight: '700' },
  progressValue: { fontSize: 12, fontWeight: '900', color: '#153f43' },
  progressTrack: { height: 8, borderRadius: 4, backgroundColor: 'rgba(0,0,0,0.05)', overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 4 },
});
