import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
} from 'react-native';
import { GlassContainer } from '../ui/GlassContainer';
import { ArrowLeft, Edit2 } from 'lucide-react-native';

const { width } = Dimensions.get('window');

const formatDate = (value: any) => {
  if (!value) return 'N/A';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toISOString().slice(0, 10);
};

export const EmployeeDetailView = ({ employee, onBack, onEdit }: { employee: any, onBack: () => void, onEdit: () => void }) => {
  const [activeTab, setActiveTab] = useState('general');

  const fullName = [employee?.firstName, employee?.lastName].filter(Boolean).join(' ') || 
                   employee?.fullName || employee?.name || 'N/A';
  const photo = employee?.document?.photograph || '';

  const renderTabContent = () => {
    if (activeTab === 'general') {
      return (
        <View style={styles.sectionWrap}>
          <View style={styles.detailTable}>
            <View style={styles.detailRow}><Text style={styles.dt}>Employee Name</Text><Text style={styles.dd}>{fullName}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Gender</Text><Text style={styles.dd}>{employee?.gender || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Marital Status</Text><Text style={styles.dd}>{employee?.maritalStatus || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Date of Birth</Text><Text style={styles.dd}>{formatDate(employee?.dob)}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Civil ID</Text><Text style={styles.dd}>{employee?.civilId || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Hiring Date</Text><Text style={styles.dd}>{formatDate(employee?.professional?.hiringDate)}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Join Date</Text><Text style={styles.dd}>{formatDate(employee?.professional?.joiningDate)}</Text></View>
          </View>

          <View style={styles.detailTable}>
            <View style={styles.detailRow}><Text style={styles.dt}>House/Apartment</Text><Text style={styles.dd}>{employee?.address?.home || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Street</Text><Text style={styles.dd}>{employee?.address?.street || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Area</Text><Text style={styles.dd}>{employee?.address?.area || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Zip Code</Text><Text style={styles.dd}>{employee?.address?.zipCode || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>City</Text><Text style={styles.dd}>{employee?.address?.city || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Country</Text><Text style={styles.dd}>{employee?.address?.country || 'N/A'}</Text></View>
          </View>
        </View>
      );
    }

    if (activeTab === 'professional') {
      return (
        <View style={styles.sectionWrap}>
          <View style={styles.detailTable}>
            <View style={styles.detailRow}><Text style={styles.dt}>ID Number</Text><Text style={styles.dd}>{employee?.empId || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Branch</Text><Text style={styles.dd}>{employee?.professional?.branch?.name || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Department</Text><Text style={styles.dd}>{employee?.professional?.department?.name || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Designation</Text><Text style={styles.dd}>{employee?.professional?.designation?.name || employee?.professional?.designationModel?.name || 'Staff'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Duty Type</Text><Text style={styles.dd}>{employee?.wage?.salaryFrequency || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Shift Slot</Text><Text style={styles.dd}>{employee?.professional?.shift?.name || 'N/A'}</Text></View>
            <View style={styles.detailRow}><Text style={styles.dt}>Salary</Text><Text style={styles.dd}>{employee?.wage?.wage ?? 'N/A'}</Text></View>
          </View>
        </View>
      );
    }

    if (activeTab === 'official') {
      return (
        <View style={styles.sectionWrap}>
          <View style={styles.detailTable}>
            <View style={styles.detailRow}><Text style={styles.dt}>Email ID</Text><Text style={styles.dd}>{employee?.officialEmail || 'N/A'}</Text></View>
          </View>
        </View>
      );
    }
  };

  return (
    <ScrollView style={styles.root}>
      <View style={styles.topArea}>
        <View style={[styles.profileCard, { flexDirection: width > 768 ? 'row' : 'column' }]}>
          <View style={styles.profileMain}>
            <View style={styles.buttonRow}>
              <TouchableOpacity onPress={onBack} style={styles.iconBtn}><ArrowLeft size={20} color="#153f43" /></TouchableOpacity>
              <TouchableOpacity onPress={onEdit} style={styles.iconBtn}><Edit2 size={18} color="#153f43" /></TouchableOpacity>
            </View>
            
            <View style={styles.photoContainer}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photo} />
              ) : (
                <View style={[styles.photo, styles.photoPlaceholder]} />
              )}
            </View>
            
            <Text style={styles.name}>{fullName}</Text>
            <Text style={styles.id}>{employee?.empId || 'N/A'}</Text>
          </View>

          <View style={styles.quickInfo}>
            <View style={styles.infoBox}>
              <Text style={styles.infoTitle}>Contact Details</Text>
              <View style={styles.infoGrid}>
                <View style={styles.infoItem}><Text style={styles.infoLabel}>Phone No.</Text><Text style={styles.infoValue}>{employee?.phoneNo || 'N/A'}</Text></View>
                <View style={styles.infoItem}><Text style={styles.infoLabel}>Email</Text><Text style={styles.infoValue} numberOfLines={1}>{employee?.officialEmail || 'N/A'}</Text></View>
                <View style={styles.infoItem}><Text style={styles.infoLabel}>City</Text><Text style={styles.infoValue}>{employee?.address?.city || 'N/A'}</Text></View>
                <View style={styles.infoItem}><Text style={styles.infoLabel}>Civil ID</Text><Text style={styles.infoValue}>{employee?.civilId || 'N/A'}</Text></View>
              </View>
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoTitle}>Job Information</Text>
              <View style={styles.infoGrid}>
                <View style={styles.infoItem}><Text style={styles.infoLabel}>Branch</Text><Text style={styles.infoValue}>{employee?.professional?.branch?.name || 'N/A'}</Text></View>
                <View style={styles.infoItem}><Text style={styles.infoLabel}>Department</Text><Text style={styles.infoValue}>{employee?.professional?.department?.name || 'N/A'}</Text></View>
                <View style={styles.infoItem}><Text style={styles.infoLabel}>Designation</Text><Text style={styles.infoValue}>{employee?.professional?.designation?.name || 'N/A'}</Text></View>
                <View style={styles.infoItem}><Text style={styles.infoLabel}>Shift</Text><Text style={styles.infoValue}>{employee?.professional?.shift?.name || 'N/A'}</Text></View>
              </View>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.tabsArea}>
        <View style={styles.tabs}>
          {['general', 'professional', 'official'].map((t) => (
            <TouchableOpacity 
              key={t} 
              style={[styles.tab, activeTab === t && styles.activeTab]} 
              onPress={() => setActiveTab(t)}
            >
              <Text style={[styles.tabText, activeTab === t && styles.activeTabText]}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.contentArea}>
        {renderTabContent()}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#f0f4f5' },
  topArea: { padding: 16 },
  profileCard: { backgroundColor: '#fff', borderRadius: 24, padding: 24, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  profileMain: { alignItems: 'center', minWidth: 200, paddingRight: width > 768 ? 24 : 0, borderRightWidth: width > 768 ? 1 : 0, borderRightColor: '#eee' },
  buttonRow: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  iconBtn: { padding: 8, backgroundColor: '#f5f8f9', borderRadius: 12 },
  photoContainer: { width: 100, height: 100, borderRadius: 50, overflow: 'hidden', marginBottom: 16, borderWidth: 3, borderColor: '#e4f0f1' },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: { backgroundColor: '#d1d5db' },
  name: { fontSize: 22, fontWeight: '800', color: '#13393c', textAlign: 'center' },
  id: { fontSize: 14, color: '#5a787b', marginTop: 4 },
  quickInfo: { flex: 1, paddingLeft: width > 768 ? 24 : 0, paddingTop: width > 768 ? 0 : 24, gap: 20 },
  infoBox: {},
  infoTitle: { fontSize: 16, fontWeight: '800', color: '#13393c', marginBottom: 12 },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  infoItem: { width: '45%' },
  infoLabel: { fontSize: 12, color: '#7d9ba7', marginBottom: 2 },
  infoValue: { fontSize: 14, fontWeight: '700', color: '#1b4c53' },
  tabsArea: { paddingHorizontal: 16, marginBottom: 12 },
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#ddd' },
  tab: { paddingVertical: 12, marginRight: 24, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTab: { borderBottomColor: '#2b6e68' },
  tabText: { fontSize: 15, fontWeight: '700', color: '#7d9ba7' },
  activeTabText: { color: '#2b6e68' },
  contentArea: { padding: 16, paddingBottom: 60 },
  sectionWrap: { gap: 16 },
  detailTable: { backgroundColor: '#fff', borderRadius: 16, padding: 16, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 5, elevation: 2 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f5f5f5' },
  dt: { fontSize: 14, color: '#7d9ba7', fontWeight: '600' },
  dd: { fontSize: 14, color: '#1b4c53', fontWeight: '800' },
});
