import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  useWindowDimensions,
  Alert,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import {
  X,
  RefreshCcw,
  Building2,
  Users,
  AlertTriangle,
  TimerReset,
  BarChart3,
  PieChart,
} from 'lucide-react-native';
import superAdminService from '../../services/superAdmin.service';
import { GlassContainer } from './GlassContainer';
import { GlassButton } from './GlassButton';

const PERIODS = [
  { key: '7d', label: '7 Days' },
  { key: '1m', label: '1 Month' },
  { key: '3m', label: '3 Months' },
  { key: '6m', label: '6 Months' },
  { key: '1y', label: '1 Year' },
  { key: 'custom', label: 'Custom' },
] as const;

const STATUS_COLORS = {
  active: '#1f8d69',
  expired: '#c3414a',
  soon: '#b8791c',
  inactive: '#6d7885',
};

const fmt = (value: unknown) => {
  if (value == null || value === '') return 'N/A';
  return String(value);
};

const parseDate = (value: unknown): Date | null => {
  if (!value) return null;
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const dayDiff = (fromDate: Date, toDate: Date) => {
  const ms = toDate.getTime() - fromDate.getTime();
  return Math.floor(ms / (24 * 60 * 60 * 1000));
};

const companyKey = (company: any, index: number) => String(company?.id || company?.tenant_id || company?.email || `row-${index}`);

const RingChart = ({ active, soon, expired }: { active: number; soon: number; expired: number }) => {
  const size = 138;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;
  const total = Math.max(1, active + soon + expired);
  const segments = [
    { key: 'active', value: active, color: STATUS_COLORS.active },
    { key: 'soon', value: soon, color: STATUS_COLORS.soon },
    { key: 'expired', value: expired, color: STATUS_COLORS.expired },
  ];

  let offset = 0;

  return (
    <View style={styles.ringWrap}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#d6e8ea"
          strokeWidth={stroke}
          fill="none"
        />
        {segments.map((segment) => {
          const ratio = segment.value / total;
          const dash = Math.max(4, circumference * ratio);
          const circle = (
            <Circle
              key={segment.key}
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={segment.color}
              strokeWidth={stroke}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circumference}`}
              strokeDashoffset={-offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
            />
          );
          offset += dash;
          return circle;
        })}
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={styles.ringCenterValue}>{total}</Text>
        <Text style={styles.ringCenterLabel}>Clients</Text>
      </View>
    </View>
  );
};

const DashboardStatCard = ({
  title,
  value,
  subtitle,
  colorA,
  colorB,
  icon,
}: {
  title: string;
  value: number;
  subtitle?: string;
  colorA: string;
  colorB: string;
  icon: React.ReactNode;
}) => {
  return (
    <GlassContainer intensity={24} tint="light" style={styles.statCardModern}>
      <View style={styles.statIconShell}>
        <LinearGradient colors={[colorA, colorB]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.statIconGlow}>
          {icon}
        </LinearGradient>
      </View>
      <View style={styles.statTextArea}>
        <Text style={styles.statTitleModern}>{title}</Text>
        <Text style={styles.statValueModern}>{value}</Text>
        {subtitle ? <Text style={styles.statSubtitleModern}>{subtitle}</Text> : null}
      </View>
    </GlassContainer>
  );
};

export function SuperAdminViewer({ moduleCode }: { moduleCode: string }) {
  const { width } = useWindowDimensions();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [extendModal, setExtendModal] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<any>(null);
  const [period, setPeriod] = useState<(typeof PERIODS)[number]['key']>('1m');
  const [customDays, setCustomDays] = useState('30');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const companies = await superAdminService.getCompanies();
      setData(Array.isArray(companies) ? companies : []);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load companies');
      setData([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData, moduleCode]);

  const analytics = useMemo(() => {
    const now = new Date();
    let active = 0;
    let expired = 0;
    let expiringSoon = 0;
    let inactive = 0;
    let inThirtyDays = 0;
    let later = 0;

    data.forEach((company) => {
      const status = String(company?.status || '').toLowerCase();
      if (status === 'active') active += 1;
      else inactive += 1;

      const endDate = parseDate(company?.subscription?.end_date);
      if (!endDate) return;

      const diff = dayDiff(now, endDate);
      if (diff < 0) expired += 1;
      else if (diff <= 7) expiringSoon += 1;
      else if (diff <= 30) inThirtyDays += 1;
      else later += 1;
    });

    const recentCompanies = [...data].reverse().slice(0, 8);
    const total = data.length;

    return {
      total,
      active,
      expired,
      expiringSoon,
      inactive,
      inThirtyDays,
      later,
      recentCompanies,
    };
  }, [data]);

  const openExtendDialog = (company: any) => {
    setSelectedCompany(company);
    setPeriod('1m');
    setCustomDays('30');
    setExtendModal(true);
  };

  const closeExtendDialog = () => {
    if (submitting) return;
    setExtendModal(false);
    setSelectedCompany(null);
  };

  const submitExtend = async () => {
    if (!selectedCompany?.tenant_id) {
      Alert.alert('Subscription Extension', 'Tenant ID missing');
      return;
    }
    const numericDays = Math.max(1, parseInt(customDays, 10) || 30);

    setSubmitting(true);
    try {
      if (period === '7d') await superAdminService.extendByDays(selectedCompany.tenant_id, 7);
      else if (period === '1m') await superAdminService.extendByMonths(selectedCompany.tenant_id, 1);
      else if (period === '3m') await superAdminService.extendByMonths(selectedCompany.tenant_id, 3);
      else if (period === '6m') await superAdminService.extendByMonths(selectedCompany.tenant_id, 6);
      else if (period === '1y') await superAdminService.extendByYears(selectedCompany.tenant_id, 1);
      else await superAdminService.extendCustomDays(selectedCompany.tenant_id, numericDays);

      closeExtendDialog();
      loadData();
    } catch (err: any) {
      Alert.alert('Subscription Extension', err?.response?.data?.message || err?.message || 'Extension failed');
    } finally {
      setSubmitting(false);
    }
  };

  const renderDashboard = () => {
    const cardWidth = width > 1300 ? '24%' : width > 880 ? '48.5%' : '100%';
    const bucketMax = Math.max(1, analytics.expired, analytics.expiringSoon, analytics.inThirtyDays, analytics.later);

    return (
      <ScrollView contentContainerStyle={styles.scrollBlock} showsVerticalScrollIndicator={false}>
        <View style={styles.metricsGridModern}>
          <View style={[styles.metricCol, { width: cardWidth }]}>
            <DashboardStatCard
              title="Total Clients"
              value={analytics.total}
              colorA="#57d1c9"
              colorB="#1f8d84"
              icon={<Building2 color="#ffffff" size={19} />}
            />
          </View>
          <View style={[styles.metricCol, { width: cardWidth }]}>
            <DashboardStatCard
              title="Active Clients"
              value={analytics.active}
              colorA="#66d58f"
              colorB="#1f8d69"
              icon={<Users color="#ffffff" size={19} />}
            />
          </View>
          <View style={[styles.metricCol, { width: cardWidth }]}>
            <DashboardStatCard
              title="Expired Clients"
              value={analytics.expired}
              colorA="#ef7a81"
              colorB="#c3414a"
              icon={<AlertTriangle color="#ffffff" size={19} />}
            />
          </View>
          <View style={[styles.metricCol, { width: cardWidth }]}>
            <DashboardStatCard
              title="Expiring Soon"
              value={analytics.expiringSoon}
              subtitle="Within 7 days"
              colorA="#f4be62"
              colorB="#b8791c"
              icon={<TimerReset color="#ffffff" size={19} />}
            />
          </View>
        </View>

        <View style={styles.analyticsRow}>
          <GlassContainer intensity={22} tint="light" style={styles.analyticsCard}>
            <View style={styles.analyticsHead}>
              <View style={styles.analyticsTitleRow}>
                <BarChart3 color="#204053" size={18} />
                <Text style={styles.analyticsTitle}>Renewal Timeline</Text>
              </View>
              <Text style={styles.analyticsSub}>Subscription health buckets</Text>
            </View>

            {[{ label: 'Expired', value: analytics.expired, color: STATUS_COLORS.expired },
              { label: '0-7 Days', value: analytics.expiringSoon, color: STATUS_COLORS.soon },
              { label: '8-30 Days', value: analytics.inThirtyDays, color: '#3277af' },
              { label: '31+ Days', value: analytics.later, color: '#6d7885' }].map((bucket) => (
              <View key={bucket.label} style={styles.barRow}>
                <Text style={styles.barLabel}>{bucket.label}</Text>
                <View style={styles.barTrack}>
                  <LinearGradient
                    colors={[bucket.color, `${bucket.color}cc`]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.barFill, { width: `${Math.max(6, (bucket.value / bucketMax) * 100)}%` }]}
                  />
                </View>
                <Text style={styles.barValue}>{bucket.value}</Text>
              </View>
            ))}
          </GlassContainer>

          <GlassContainer intensity={22} tint="light" style={styles.analyticsCard}>
            <View style={styles.analyticsHead}>
              <View style={styles.analyticsTitleRow}>
                <PieChart color="#204053" size={18} />
                <Text style={styles.analyticsTitle}>Client Status Mix</Text>
              </View>
              <Text style={styles.analyticsSub}>Active vs soon vs expired</Text>
            </View>

            <View style={styles.statusMixWrap}>
              <RingChart active={analytics.active} soon={analytics.expiringSoon} expired={analytics.expired} />
              <View style={styles.legendBox}>
                {[
                  { label: 'Active', value: analytics.active, color: STATUS_COLORS.active },
                  { label: 'Expiring Soon', value: analytics.expiringSoon, color: STATUS_COLORS.soon },
                  { label: 'Expired', value: analytics.expired, color: STATUS_COLORS.expired },
                  { label: 'Inactive', value: analytics.inactive, color: STATUS_COLORS.inactive },
                ].map((item) => (
                  <View key={item.label} style={styles.legendRow}>
                    <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                    <Text style={styles.legendLabel}>{item.label}</Text>
                    <Text style={styles.legendValue}>{item.value}</Text>
                  </View>
                ))}
              </View>
            </View>
          </GlassContainer>
        </View>

        <GlassContainer intensity={20} tint="light" style={styles.tableCard}>
          <View style={styles.sectionTopRow}>
            <Text style={styles.sectionHeader}>Recent Registrations</Text>
            <TouchableOpacity style={styles.refreshBtn} onPress={loadData}>
              <RefreshCcw color="#204053" size={15} />
              <Text style={styles.refreshBtnText}>Refresh</Text>
            </TouchableOpacity>
          </View>
          {renderRecentTable(analytics.recentCompanies)}
        </GlassContainer>
      </ScrollView>
    );
  };

  const renderRecentTable = (items: any[]) => {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.tableWrap}>
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={[styles.th, { width: 220 }]}>Company</Text>
            <Text style={[styles.th, { width: 240 }]}>Email</Text>
            <Text style={[styles.th, { width: 130 }]}>Status</Text>
            <Text style={[styles.th, { width: 190 }]}>Package</Text>
            <Text style={[styles.th, { width: 150 }]}>End Date</Text>
          </View>
          {items.length === 0 ? (
            <View style={styles.emptyRow}><Text style={styles.emptyText}>No companies found</Text></View>
          ) : (
            items.map((company, index) => {
              return (
                <View key={companyKey(company, index)} style={[styles.tableRow, index % 2 === 1 && styles.rowAlt]}>
                  <Text style={[styles.td, { width: 220 }]} numberOfLines={1}>{fmt(company?.companyName)}</Text>
                  <Text style={[styles.td, { width: 240 }]} numberOfLines={1}>{fmt(company?.email)}</Text>
                  <View style={{ width: 130 }}>
                    <Text style={[styles.statusChip, String(company?.status || '').toLowerCase() === 'active' ? styles.statusChipOk : styles.statusChipMuted]}>
                      {fmt(company?.status)}
                    </Text>
                  </View>
                  <Text style={[styles.td, { width: 190 }]} numberOfLines={1}>{fmt(company?.subscription?.package_name)}</Text>
                  <Text style={[styles.td, { width: 150 }]} numberOfLines={1}>{fmt(company?.subscription?.end_date)}</Text>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    );
  };

  const renderCompaniesTable = () => {
    return (
      <ScrollView contentContainerStyle={styles.tableScrollOuter}>
        <GlassContainer intensity={20} tint="light" style={styles.tableCard}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.tableWrap}>
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={[styles.th, { width: 90 }]}>Logo</Text>
                <Text style={[styles.th, { width: 220 }]}>Company Name</Text>
                <Text style={[styles.th, { width: 180 }]}>Prefix</Text>
                <Text style={[styles.th, { width: 240 }]}>Email</Text>
                <Text style={[styles.th, { width: 130 }]}>Status</Text>
                <Text style={[styles.th, { width: 190 }]}>Package</Text>
                <Text style={[styles.th, { width: 170 }]}>Actions</Text>
              </View>

              {loading ? (
                <View style={styles.emptyRow}><Text style={styles.emptyText}>Loading companies...</Text></View>
              ) : data.length === 0 ? (
                <View style={styles.emptyRow}><Text style={styles.emptyText}>No companies found</Text></View>
              ) : (
                data.map((company, index) => (
                  <View key={companyKey(company, index)} style={[styles.tableRow, index % 2 === 1 && styles.rowAlt]}>
                    <View style={[styles.td, { width: 90 }]}>
                      <View style={styles.logoBubble}>
                        <Text style={styles.logoBubbleText}>{fmt(company?.companyName).slice(0, 1).toUpperCase()}</Text>
                      </View>
                    </View>
                    <Text style={[styles.td, { width: 220 }]} numberOfLines={1}>{fmt(company?.companyName)}</Text>
                    <Text style={[styles.td, { width: 180 }]} numberOfLines={1}>{fmt(company?.companyPrefix)}</Text>
                    <Text style={[styles.td, { width: 240 }]} numberOfLines={1}>{fmt(company?.email)}</Text>
                    <View style={{ width: 130 }}>
                      <Text style={[styles.statusChip, String(company?.status || '').toLowerCase() === 'active' ? styles.statusChipOk : styles.statusChipMuted]}>
                        {fmt(company?.status)}
                      </Text>
                    </View>
                    <Text style={[styles.td, { width: 190 }]} numberOfLines={1}>{fmt(company?.subscription?.package_name)}</Text>
                    <View style={[styles.tableActionCell, { width: 170 }]}>
                      <TouchableOpacity style={styles.inlineGhostBtn}>
                        <Text style={styles.inlineGhostBtnText}>View</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        </GlassContainer>
      </ScrollView>
    );
  };

  const renderSubscriptionTable = () => {
    return (
      <ScrollView contentContainerStyle={styles.tableScrollOuter}>
        <GlassContainer intensity={20} tint="light" style={styles.tableCard}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.tableWrap}>
              <View style={[styles.tableRow, styles.tableHeader]}>
                <Text style={[styles.th, { width: 220 }]}>Company Name</Text>
                <Text style={[styles.th, { width: 240 }]}>Email</Text>
                <Text style={[styles.th, { width: 130 }]}>Status</Text>
                <Text style={[styles.th, { width: 150 }]}>Start Date</Text>
                <Text style={[styles.th, { width: 150 }]}>End Date</Text>
                <Text style={[styles.th, { width: 190 }]}>Package</Text>
                <Text style={[styles.th, { width: 170 }]}>Extend</Text>
              </View>

              {loading ? (
                <View style={styles.emptyRow}><Text style={styles.emptyText}>Loading subscriptions...</Text></View>
              ) : data.length === 0 ? (
                <View style={styles.emptyRow}><Text style={styles.emptyText}>No subscriptions found</Text></View>
              ) : (
                data.map((company, index) => (
                  <View key={companyKey(company, index)} style={[styles.tableRow, index % 2 === 1 && styles.rowAlt]}>
                    <Text style={[styles.td, { width: 220 }]} numberOfLines={1}>{fmt(company?.companyName)}</Text>
                    <Text style={[styles.td, { width: 240 }]} numberOfLines={1}>{fmt(company?.email)}</Text>
                    <View style={{ width: 130 }}>
                      <Text style={[styles.statusChip, String(company?.status || '').toLowerCase() === 'active' ? styles.statusChipOk : styles.statusChipMuted]}>
                        {fmt(company?.status)}
                      </Text>
                    </View>
                    <Text style={[styles.td, { width: 150 }]} numberOfLines={1}>{fmt(company?.subscription?.start_date)}</Text>
                    <Text style={[styles.td, { width: 150 }]} numberOfLines={1}>{fmt(company?.subscription?.end_date)}</Text>
                    <Text style={[styles.td, { width: 190 }]} numberOfLines={1}>{fmt(company?.subscription?.package_name)}</Text>
                    <View style={[styles.tableActionCell, { width: 170 }]}> 
                      <GlassButton
                        title="Extend"
                        onPress={() => openExtendDialog(company)}
                        colors={['#225a72', '#203f62']}
                        style={styles.extendBtn}
                      />
                    </View>
                  </View>
                ))
              )}
            </View>
          </ScrollView>
        </GlassContainer>
      </ScrollView>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerAreaModern}>
        <View>
          <Text style={styles.pageTitleModern}>
            {moduleCode === 'dashboard' ? 'Super Admin Dashboard' : moduleCode === 'subscription' ? 'Subscription' : 'Companies'}
          </Text>
          <Text style={styles.pageSubTitleModern}>
            {moduleCode === 'dashboard'
              ? 'Modern analytics and real-time subscription health view'
              : moduleCode === 'subscription'
                ? 'Manage all subscription plans in table format'
                : 'Manage registered companies in table format'}
          </Text>
        </View>

        <TouchableOpacity style={styles.refreshBtnMain} onPress={loadData}>
          <RefreshCcw color="#203f52" size={16} />
          <Text style={styles.refreshBtnMainText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {loading && moduleCode === 'dashboard' ? (
        <View style={styles.centerBox}><ActivityIndicator size="large" color="#1f8d84" /></View>
      ) : moduleCode === 'dashboard' ? (
        renderDashboard()
      ) : moduleCode === 'subscription' ? (
        renderSubscriptionTable()
      ) : (
        renderCompaniesTable()
      )}

      <Modal visible={extendModal} transparent animationType="fade" onRequestClose={closeExtendDialog}>
        <View style={styles.modalOverlay}>
          <GlassContainer intensity={62} tint="light" style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Extend Subscription</Text>
              <TouchableOpacity onPress={closeExtendDialog} disabled={submitting}>
                <X color="#23384a" size={22} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubTitle}>Company: {fmt(selectedCompany?.companyName)}</Text>
            <Text style={styles.modalSubTitle}>Current End: {fmt(selectedCompany?.subscription?.end_date)}</Text>

            <View style={styles.pillRow}>
              {PERIODS.map((item) => (
                <TouchableOpacity
                  key={item.key}
                  onPress={() => setPeriod(item.key)}
                  style={[styles.periodPill, period === item.key && styles.periodPillActive]}
                  disabled={submitting}
                >
                  <Text style={[styles.periodText, period === item.key && styles.periodTextActive]}>{item.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            {period === 'custom' ? (
              <View style={styles.customInputRow}>
                <Text style={styles.customLabel}>Enter Custom Days</Text>
                <TextInput
                  style={styles.customInput}
                  keyboardType="numeric"
                  value={customDays}
                  onChangeText={setCustomDays}
                  placeholder="e.g. 15"
                  placeholderTextColor="#6f8496"
                />
              </View>
            ) : null}

            <View style={styles.modalActions}>
              <GlassButton
                title="Cancel"
                onPress={closeExtendDialog}
                colors={['rgba(200,200,200,0.45)', 'rgba(200,200,200,0.65)']}
                textStyle={{ color: '#2e3d4a' }}
                style={styles.modalActionBtn}
                disabled={submitting}
              />
              <GlassButton
                title={submitting ? 'Submitting...' : 'Extend Plan'}
                onPress={submitExtend}
                colors={['#225a72', '#203f62']}
                style={styles.modalActionBtn}
                disabled={submitting}
              />
            </View>
          </GlassContainer>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerAreaModern: {
    marginBottom: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  pageTitleModern: {
    fontSize: 30,
    fontWeight: '900',
    color: '#123149',
    letterSpacing: 0.2,
  },
  pageSubTitleModern: {
    marginTop: 3,
    fontSize: 13,
    color: '#4f6979',
    fontWeight: '600',
  },
  refreshBtnMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#c0d6dd',
    backgroundColor: 'rgba(255,255,255,0.68)',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  refreshBtnMainText: {
    color: '#203f52',
    fontWeight: '700',
    fontSize: 12,
  },
  errorText: {
    color: '#c3414a',
    marginBottom: 12,
    fontWeight: '700',
    fontSize: 14,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBlock: {
    paddingBottom: 40,
    gap: 14,
  },
  metricsGridModern: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  metricCol: {
    marginBottom: 2,
  },
  statCardModern: {
    borderRadius: 18,
    minHeight: 118,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: 'rgba(183, 206, 214, 0.8)',
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  statIconShell: {
    width: 60,
    height: 60,
    borderRadius: 18,
    marginRight: 12,
    shadowColor: '#183341',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 4,
  },
  statIconGlow: {
    flex: 1,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statTextArea: {
    flex: 1,
  },
  statTitleModern: {
    color: '#516879',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  statValueModern: {
    color: '#102c43',
    fontSize: 35,
    fontWeight: '900',
    marginTop: 2,
    lineHeight: 38,
  },
  statSubtitleModern: {
    color: '#607a87',
    fontSize: 11,
    marginTop: 3,
    fontWeight: '600',
  },
  analyticsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  analyticsCard: {
    flex: 1,
    minWidth: 300,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(183, 206, 214, 0.8)',
    backgroundColor: 'rgba(255,255,255,0.8)',
    padding: 14,
  },
  analyticsHead: {
    marginBottom: 8,
  },
  analyticsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  analyticsTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#18384f',
  },
  analyticsSub: {
    color: '#5f7684',
    marginTop: 2,
    fontSize: 12,
    fontWeight: '600',
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  barLabel: {
    width: 78,
    color: '#3a5568',
    fontWeight: '700',
    fontSize: 12,
  },
  barTrack: {
    flex: 1,
    height: 14,
    borderRadius: 10,
    backgroundColor: '#d8e7eb',
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 10,
  },
  barValue: {
    width: 30,
    textAlign: 'right',
    color: '#203f52',
    fontWeight: '800',
    fontSize: 12,
  },
  statusMixWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  ringWrap: {
    width: 138,
    height: 138,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
  },
  ringCenterValue: {
    fontSize: 30,
    fontWeight: '900',
    color: '#102c43',
    lineHeight: 32,
  },
  ringCenterLabel: {
    color: '#607a87',
    fontWeight: '700',
    fontSize: 11,
  },
  legendBox: {
    flex: 1,
    marginLeft: 14,
    gap: 8,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    marginRight: 8,
  },
  legendLabel: {
    flex: 1,
    fontSize: 12,
    color: '#2f4a5c',
    fontWeight: '700',
  },
  legendValue: {
    fontSize: 12,
    color: '#102c43',
    fontWeight: '900',
  },
  tableScrollOuter: {
    paddingBottom: 26,
  },
  tableCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(183, 206, 214, 0.8)',
    backgroundColor: 'rgba(255,255,255,0.8)',
    padding: 10,
  },
  tableWrap: {
    minWidth: 980,
  },
  sectionTopRow: {
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionHeader: {
    fontSize: 20,
    fontWeight: '800',
    color: '#17374e',
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: '#c6dce2',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: '#f4fbfc',
  },
  refreshBtnText: {
    color: '#204053',
    fontWeight: '700',
    fontSize: 12,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#d7e7ea',
    minHeight: 52,
    paddingHorizontal: 6,
  },
  tableHeader: {
    backgroundColor: '#edf6f8',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomColor: '#cadee4',
    minHeight: 46,
  },
  th: {
    color: '#35566a',
    fontWeight: '800',
    fontSize: 12,
    textTransform: 'uppercase',
  },
  td: {
    color: '#12354d',
    fontWeight: '600',
    fontSize: 13,
    paddingRight: 8,
  },
  rowAlt: {
    backgroundColor: 'rgba(246, 251, 252, 0.9)',
  },
  emptyRow: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#5f7584',
    fontSize: 14,
    fontWeight: '700',
  },
  statusChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    overflow: 'hidden',
  },
  statusChipOk: {
    backgroundColor: '#e2f4eb',
    color: '#1f8d69',
  },
  statusChipMuted: {
    backgroundColor: '#e8edf1',
    color: '#516273',
  },
  logoBubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#d2e9ed',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#b6d6de',
  },
  logoBubbleText: {
    color: '#19445c',
    fontWeight: '900',
    fontSize: 14,
  },
  tableActionCell: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inlineGhostBtn: {
    borderWidth: 1,
    borderColor: '#b7d0d8',
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: '#f5fbfc',
  },
  inlineGhostBtnText: {
    color: '#2a5169',
    fontWeight: '700',
    fontSize: 12,
  },
  extendBtn: {
    height: 34,
    minWidth: 96,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10,20,30,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContent: {
    width: '100%',
    maxWidth: 520,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(200, 221, 226, 0.9)',
    backgroundColor: '#f2f9fa',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  modalTitle: {
    color: '#1a3d54',
    fontSize: 22,
    fontWeight: '900',
  },
  modalSubTitle: {
    color: '#4e6678',
    fontSize: 13,
    marginTop: 2,
    fontWeight: '600',
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  periodPill: {
    borderRadius: 99,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#bdd5dc',
    backgroundColor: '#f5fbfc',
  },
  periodPillActive: {
    borderColor: '#24556f',
    backgroundColor: '#24556f',
  },
  periodText: {
    color: '#2b5267',
    fontWeight: '700',
    fontSize: 12,
  },
  periodTextActive: {
    color: '#ffffff',
  },
  customInputRow: {
    marginTop: 14,
  },
  customLabel: {
    marginBottom: 7,
    color: '#395468',
    fontWeight: '700',
    fontSize: 12,
  },
  customInput: {
    backgroundColor: '#ffffff',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#bed7df',
    height: 44,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#17374e',
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  modalActionBtn: {
    flex: 1,
    height: 42,
  },
});
