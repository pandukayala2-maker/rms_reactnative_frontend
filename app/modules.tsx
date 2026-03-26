import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { 
  FadeInDown, 
  useAnimatedStyle, 
  useSharedValue, 
  withSpring,
} from 'react-native-reanimated';
import { useAuth } from '../src/context/AuthContext';
import { MODULE_CARDS } from '../src/config/panel.config';

const AnimatedTouchableOpacity = Animated.createAnimatedComponent(TouchableOpacity);

type ModuleNode = {
  id: string;
  moduleKey: string;
  image: any;
  title: string;
  imageScale?: number;
  imageOffsetY?: number;
}

const moduleNodes: ModuleNode[] = [
  { id: 'admin', moduleKey: 'admin', image: require('../assets/images/module_admin_goal.png'), title: 'Admin', imageScale: 0.85, imageOffsetY: 0 },
  { id: 'hr', moduleKey: 'hr', image: require('../assets/images/module_hr_goal.png'), title: 'HR', imageScale: 0.85, imageOffsetY: 0 },
  { id: 'reports', moduleKey: 'reports', image: require('../assets/images/module_reports_goal.png'), title: 'Reports', imageScale: 1, imageOffsetY: 0 },
  { id: 'menu', moduleKey: 'menu', image: require('../assets/images/module_menu_goal.png'), title: 'Menu', imageScale: 1, imageOffsetY: 0 },
  { id: 'inventory', moduleKey: 'inventory', image: require('../assets/images/module_inventory_goal.png'), title: 'Inventory', imageScale: 1, imageOffsetY: 0 },
  { id: 'pos', moduleKey: 'pos', image: require('../assets/images/module_pos_goal.png'), title: 'POS Counter', imageScale: 1, imageOffsetY: 0 },
];

function ModuleCard({ node, index, contentWidth, columnsCount, canAccess, openModule }: { 
  node: ModuleNode, 
  index: number, 
  contentWidth: number, 
  columnsCount: number, 
  canAccess: (key: string) => boolean,
  openModule: (key: string) => void
}) {
  const { width } = useWindowDimensions();
  const disabled = !canAccess(node.moduleKey);
  const gutter = 30;
  const itemWidth = (contentWidth - gutter * (columnsCount - 1)) / columnsCount;
  
  const scale = useSharedValue(1);

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = () => {
    scale.value = withSpring(0.95);
  };
  const onPressOut = () => {
    scale.value = withSpring(1);
  };

  return (
    <Animated.View 
      entering={FadeInDown.delay(index * 100).springify().damping(12)}
      style={[styles.cardWrapper, { width: itemWidth }]}
    >
      <AnimatedTouchableOpacity
        style={[styles.transparentContainer, animatedButtonStyle, disabled && styles.cardDisabled]}
        disabled={disabled}
        onPress={() => openModule(node.moduleKey)}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        activeOpacity={0.9}
      >
        <View style={styles.imageContainer}>
           <Image 
              source={node.image} 
              style={styles.moduleImage}
              resizeMode="contain" 
           />
        </View>
      </AnimatedTouchableOpacity>
    </Animated.View>
  );
}

export default function ModuleScreen() {
  const router = useRouter();
  const { user, authRole } = useAuth();
  const { width } = useWindowDimensions();

  const getColumnsCount = () => {
    if (width < 480) return 1;
    return 3;
  };

  const columnsCount = getColumnsCount();
  const contentWidth = Math.min(width - 48, 1200);

  const employeeModules = useMemo(() => {
    if (authRole !== 'employee') return [];
    return (user?.roles?.moduleModel ?? [])
      .map((m: any) => String(m?.name ?? '').toLowerCase())
      .filter(Boolean);
  }, [authRole, user]);

  const canAccess = (key: string) => authRole !== 'employee' || employeeModules.includes(key);
  const openModule = (key: string) => router.push(`/(panel)?module=${encodeURIComponent(key)}`);

  const visibleNodes = useMemo(() => {
    const map = new Map(MODULE_CARDS.map(m => [m.key, m]));
    return moduleNodes.filter(n => map.has(n.moduleKey));
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#ffffff', '#f8fafc', '#ffffff']}
        style={StyleSheet.absoluteFill}
      />
      
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView 
          contentContainerStyle={styles.scrollContent} 
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.grid, { width: contentWidth }]}>
            {visibleNodes.map((node, index) => (
              <ModuleCard 
                key={node.id}
                node={node}
                index={index}
                contentWidth={contentWidth}
                columnsCount={columnsCount}
                canAccess={canAccess}
                openModule={openModule}
              />
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { 
    paddingTop: 60,
    paddingBottom: 80,
    alignItems: 'center' 
  },
  grid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'center',
    gap: 30,
    rowGap: 10,
  },
  cardWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  transparentContainer: { 
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  imageContainer: {
    width: '100%',
    height: 240,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  moduleImage: { 
    width: '90%',
    height: '90%',
  },
  cardDisabled: { 
    opacity: 0.5,
  },
});

