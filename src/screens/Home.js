import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  ScrollView, SafeAreaView, Animated,
  Dimensions, StatusBar
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, orderBy, limit, onSnapshot, getCountFromServer } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import DrawerMenu from '../components/DrawerMenu';

const { width } = Dimensions.get('window');

const FRAUD_TYPE_COLORS = {
  'Krāpšana internetā': '#CC0000',
  'Telefona krāpšana': '#CC0000',
  'SMS krāpšana': '#CC0000',
  'E-pasta krāpšana': '#CC0000',
  'Investīciju krāpšana': '#CC0000',
};

export default function Home({ navigation }) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [recentReports, setRecentReports] = useState([]);
  const [stats, setStats] = useState({ total: 0, weekly: 0, users: 0 });
  const drawerAnim = useRef(new Animated.Value(-width * 0.8)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;
  const user = auth.currentUser;

  useEffect(() => {
    // Jaunākie ziņojumi
    const q = query(
      collection(db, 'reports'),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
    const unsub = onSnapshot(q, (snap) => {
      setRecentReports(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    });

    // Statistika
    const fetchStats = async () => {
      try {
        const totalSnap = await getCountFromServer(collection(db, 'reports'));
        const usersSnap = await getCountFromServer(collection(db, 'users'));

        // Šīs nedēļas ziņojumi
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weeklyQ = query(
          collection(db, 'reports'),
          orderBy('createdAt', 'desc')
        );
        const weeklySnap = await getCountFromServer(weeklyQ);

        setStats({
          total: totalSnap.data().count,
          weekly: weeklySnap.data().count,
          users: usersSnap.data().count,
        });
      } catch (e) {
        console.log('Stats error:', e);
      }
    };
    fetchStats();

    return () => unsub();
  }, []);

  const openDrawer = () => {
    setDrawerOpen(true);
    Animated.parallel([
      Animated.timing(drawerAnim, { toValue: 0, duration: 280, useNativeDriver: true }),
      Animated.timing(overlayAnim, { toValue: 0.5, duration: 280, useNativeDriver: true }),
    ]).start();
  };

  const closeDrawer = () => {
    Animated.parallel([
      Animated.timing(drawerAnim, { toValue: -width * 0.8, duration: 250, useNativeDriver: true }),
      Animated.timing(overlayAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(() => setDrawerOpen(false));
  };

  const formatAmount = (amount) => {
    if (!amount || amount === 0) return '';
    return `€${amount.toLocaleString()}`;
  };

  const timeAgo = (timestamp) => {
    if (!timestamp) return '';
    const now = new Date();
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const diff = Math.floor((now - date) / 1000 / 60);
    if (diff < 60) return `Pirms ${diff} min`;
    if (diff < 1440) return `Pirms ${Math.floor(diff / 60)} stundām`;
    return 'Vakar';
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#f5f5f5' }}>
      <StatusBar barStyle="light-content" backgroundColor="#CC0000" />

      {/* Drawer overlay */}
      {drawerOpen && (
        <Animated.View
          style={[styles.overlay, { opacity: overlayAnim }]}
          pointerEvents="auto"
        >
          <TouchableOpacity style={{ flex: 1 }} onPress={closeDrawer} />
        </Animated.View>
      )}

      {/* Drawer */}
      <Animated.View style={[styles.drawer, { transform: [{ translateX: drawerAnim }] }]}>
        <DrawerMenu
          navigation={navigation}
          onClose={closeDrawer}
          user={user}
        />
      </Animated.View>

      <ScrollView stickyHeaderIndices={[0]}>
        {/* Header */}
        <View style={styles.header}>
          <SafeAreaView>
            <View style={styles.headerRow}>
              <TouchableOpacity onPress={openDrawer}>
                <Ionicons name="menu" size={28} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity>
                <Ionicons name="notifications-outline" size={26} color="#fff" />
              </TouchableOpacity>
            </View>
            <Text style={styles.headerGreeting}>Sveiki!</Text>
            <Text style={styles.headerSubtitle}>Drošāka vide sākas ar tevi!</Text>
          </SafeAreaView>
        </View>

        {/* Stats cards */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#2196F3' }]}>{stats.total.toLocaleString()}</Text>
            <Text style={styles.statLabel}>Kopā ziņojumi</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#FF9800' }]}>{stats.weekly}</Text>
            <Text style={styles.statLabel}>Šajā nedēļā</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#4CAF50' }]}>{stats.users}</Text>
            <Text style={styles.statLabel}>Aktīvi lietotāji</Text>
          </View>
        </View>

        {/* Action buttons */}
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: '#CC0000' }]}
            onPress={() => navigation.navigate('ReportFraud')}
          >
            <Ionicons name="warning-outline" size={32} color="#fff" />
            <Text style={styles.actionText}>Ziņot par{'\n'}krāpšanu</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: '#1565C0' }]}
            onPress={() => navigation.navigate('AllReports')}
          >
            <Ionicons name="document-text-outline" size={32} color="#fff" />
            <Text style={styles.actionText}>Ziņojumu{'\n'}saraksts</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: '#7B1FA2' }]}
            onPress={() => navigation.navigate('MyReports')}
          >
            <Ionicons name="chatbubble-outline" size={32} color="#fff" />
            <Text style={styles.actionText}>Mani{'\n'}ziņojumi</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionCard, { backgroundColor: '#2E7D32' }]}
            onPress={() => navigation.navigate('SafetyTips')}
          >
            <Ionicons name="shield-outline" size={32} color="#fff" />
            <Text style={styles.actionText}>Drošības{'\n'}padomi</Text>
          </TouchableOpacity>
        </View>

        {/* Recent reports */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Jaunākie ziņojumi</Text>

          {recentReports.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Nav ziņojumu</Text>
            </View>
          ) : (
            recentReports.map((report) => (
              <TouchableOpacity
                key={report.id}
                style={styles.reportCard}
                onPress={() => navigation.navigate('SingleReport', { reportId: report.id })}
              >
                <View style={styles.reportCardHeader}>
                  <View style={styles.reportTypeRow}>
                    <Text style={styles.reportType}>{report.fraudType || 'Nezināms tips'}</Text>
                    {report.status === 'verified' && (
                      <View style={styles.verifiedBadge}>
                        <Text style={styles.verifiedText}>Verificēts</Text>
                      </View>
                    )}
                  </View>
                  {report.amount > 0 && (
                    <Text style={styles.reportAmount}>€{report.amount.toLocaleString()}</Text>
                  )}
                </View>
                <Text style={styles.reportTitle} numberOfLines={1}>{report.description}</Text>
                <Text style={styles.reportTime}>{timeAgo(report.createdAt)}</Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#CC0000',
    paddingHorizontal: 20,
    paddingBottom: 24,
    paddingTop: 40,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingTop: 8,
  },
  headerGreeting: {
    fontSize: 26,
    fontWeight: '800',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 6,
    marginBottom: 16,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 16,
    gap: 12,
    marginBottom: 24,
  },
  actionCard: {
    width: (width - 44) / 2,
    borderRadius: 16,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 120,
    gap: 10,
  },
  actionText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 20,
  },
  section: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1a1a2e',
    marginBottom: 14,
  },
  reportCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  reportCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  reportTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reportType: {
    fontSize: 12,
    fontWeight: '700',
    color: '#CC0000',
  },
  verifiedBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
  },
  verifiedText: {
    fontSize: 11,
    color: '#2E7D32',
    fontWeight: '600',
  },
  reportAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: '#CC0000',
  },
  reportTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a2e',
    marginBottom: 6,
  },
  reportTime: {
    fontSize: 12,
    color: '#999',
  },
  emptyCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 30,
    alignItems: 'center',
  },
  emptyText: {
    color: '#999',
    fontSize: 15,
  },
  overlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: '#000',
    zIndex: 10,
  },
  drawer: {
    position: 'absolute',
    top: 0, left: 0, bottom: 0,
    width: width * 0.8,
    zIndex: 20,
  },
});