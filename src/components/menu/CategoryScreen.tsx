import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
  Dimensions,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Search, MoreVertical, Plus } from 'lucide-react-native';
import { apiService } from '../../services/api.service';

const { width } = Dimensions.get('window');

interface Category {
  _id?: string;
  id?: string;
  name?: string;
  image?: string;
  photo?: string;
  status?: boolean;
  isActive?: boolean;
}

export default function CategoryScreen() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      // Try /category first
      const res = await apiService.get('/category', { params: { isAll: true } });
      const data = res?.data?.data || res?.data || res || [];
      setCategories(Array.isArray(data) ? data : []);
    } catch (err) {
      console.warn('Failed to load categories', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const stats = useMemo(() => {
    const total = categories.length;
    const active = categories.filter((c) => c.status || c.isActive).length;
    return {
      total,
      active,
      inactive: total - active,
    };
  }, [categories]);

  const filtered = useMemo(() => {
    if (!search.trim()) return categories;
    const lower = search.toLowerCase();
    return categories.filter((c) => (c.name || '').toLowerCase().includes(lower));
  }, [categories, search]);

  const getImageUrl = (cat: Category) => cat.image || cat.photo || null;
  const getId = (cat: Category) => cat._id || cat.id || Math.random().toString();

  return (
    <View style={styles.container}>
      {/* Dynamic Cosmic Background */}
      <LinearGradient
        colors={['#84c4c9', '#5da5aa', '#a4d6d8', '#cfe9e9']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.starryOverlay} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Top Header Panel */}
        <BlurView intensity={45} tint="light" style={styles.headerGlass}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.title}>Category</Text>
              <Text style={styles.subtitle}>Create and manage menu categories</Text>
              <View style={styles.statsRow}>
                <View style={styles.statPill}>
                  <Text style={styles.statText}>Total: {stats.total}</Text>
                </View>
                <View style={styles.statPill}>
                  <Text style={styles.statText}>Active: {stats.active}</Text>
                </View>
                <View style={styles.statPill}>
                  <Text style={styles.statText}>Inactive: {stats.inactive}</Text>
                </View>
              </View>
            </View>

            <View style={styles.actionsBox}>
              <View style={styles.searchGlass}>
                <TextInput
                  style={styles.searchInput}
                  placeholder="Search here..."
                  placeholderTextColor="#5a787b"
                  value={search}
                  onChangeText={setSearch}
                />
                <Search size={18} color="#5a787b" style={{ marginRight: 12 } as any} />
              </View>
              <TouchableOpacity activeOpacity={0.8}>
                <LinearGradient
                  colors={['#4eb5b1', '#2f817f']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.btnPrimary}
                >
                  <Text style={styles.btnText}>Add Category</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </BlurView>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color="#ffffff" />
          </View>
        ) : (
          <View style={styles.grid}>
            {filtered.map((cat, i) => {
              const img = getImageUrl(cat);
              return (
                <BlurView intensity={35} tint="light" key={getId(cat) + i} style={styles.cardGlass}>
                  <TouchableOpacity style={styles.kebabBtn}>
                    <MoreVertical size={16} color="#456668" />
                  </TouchableOpacity>
                  <View style={styles.cardImageRing}>
                    <View style={styles.cardImageInner}>
                      {img ? (
                        <Image source={{ uri: img }} style={styles.cardImage} />
                      ) : (
                        <Text style={styles.cardPlaceholderTxt}>
                          {cat.name ? cat.name.charAt(0).toUpperCase() : '?'}
                        </Text>
                      )}
                    </View>
                  </View>
                  <Text style={styles.cardTitle} numberOfLines={1}>{cat.name || 'Untitled'}</Text>
                </BlurView>
              );
            })}
            {filtered.length === 0 && !loading && (
              <Text style={styles.emptyText}>No categories found</Text>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  starryOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  scrollContent: {
    padding: 20,
    gap: 20,
  },
  headerGlass: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
    overflow: 'hidden',
  },
  headerTop: {
    flexDirection: width > 768 ? 'row' : 'column',
    justifyContent: 'space-between',
    alignItems: width > 768 ? 'flex-start' : 'stretch',
    gap: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#153f43',
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#466b6d',
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  statPill: {
    backgroundColor: 'rgba(255,255,255,0.6)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  statText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2a6a6c',
  },
  actionsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  searchGlass: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
    borderRadius: 24,
    height: 44,
    minWidth: 260,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 16,
    fontSize: 14,
    color: '#1e4245',
  },
  btnPrimary: {
    height: 44,
    paddingHorizontal: 20,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1d5e5c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  btnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  centerBox: {
    minHeight: 200,
    justifyContent: 'center',
    alignItems: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  cardGlass: {
    width: width > 1024 ? '18%' : width > 768 ? '23%' : width > 480 ? '30%' : '46%',
    minWidth: 140,
    aspectRatio: 0.85,
    borderRadius: 24,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.7)',
    overflow: 'hidden',
  },
  kebabBtn: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  cardImageRing: {
    width: '70%',
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.4)',
    padding: 6,
    marginTop: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  cardImageInner: {
    flex: 1,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  cardPlaceholderTxt: {
    fontSize: 28,
    fontWeight: '800',
    color: '#8bbec1',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#154146',
    marginTop: 16,
    textAlign: 'center',
  },
  emptyText: {
    width: '100%',
    textAlign: 'center',
    color: '#154146',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 40,
  },
});
