import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  FlatList, SafeAreaView, StatusBar, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import Toast from '../components/Toast';

const STATUS_CONFIG = {
  verified: { label: 'Verificēts', icon: 'checkmark-circle', bg: '#E8F5E9', color: '#2E7D32' },
  pending:  { label: 'Gaida pārbaudi', icon: 'time', bg: '#FFFDE7', color: '#F59E0B' },
  rejected: { label: 'Noraidīts', icon: 'close-circle', bg: '#FFEBEE', color: '#CC0000' },
};

export default function MyReports({ navigation }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!auth.currentUser) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'reports'),
      where('userId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setReports(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      (error) => {
        console.log('MyReports error:', error);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const verified = reports.filter(r => r.status === 'verified').length;
  const pending  = reports.filter(r => r.status === 'pending').length;

  const formatDate = (ts) => {
    if (!ts) return '';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return `${d.getDate().toString().padStart(2,'0')}.${(d.getMonth()+1).toString().padStart(2,'0')}.${d.getFullYear()}`;
  };

  const renderItem = ({ item }) => {
    const sc = STATUS_CONFIG[item.status] || STATUS_CONFIG.pending;
    return (
      <TouchableOpacity
        style={styles.reportCard}
        onPress={() => navigation.navigate('SingleReport', { reportId: item.id })}
      >
        <View style={styles.cardTopRow}>
          <Text style={styles.fraudType}>{item.fraudType}</Text>
          <View style={[styles.statusBadge, { backgroundColor: sc.bg }]}>
            <Ionicons name={sc.icon} size={12} color={sc.color} />
            <Text style={[styles.statusText, { color: sc.color }]}> {sc.label}</Text>
          </View>
          {item.amount > 0 && (
            <Text style={styles.amountText}>€{item.amount.toLocaleString()}</Text>
          )}
        </View>
        <Text style={styles.cardTitle} numberOfLines={2}>{item.description}</Text>
        <View style={styles.cardBottomRow}>
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
          <View style={styles.viewsRow}>
            <Ionicons name="eye-outline" size={14} color="#999" />
            <Text style={styles.viewsText}> {item.views || 0} skatījumi</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // Tukšais stāvoklis
  const EmptyState = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconCircle}>
        <Ionicons name="chatbubble-outline" size={44} color="#C084FC" />
      </View>
      <Text style={styles.emptyTitle}>Nav ziņojumu</Text>
      <Text style={styles.emptySubtitle}>
        Jūs vēl neesat iesnieguši nevienu ziņojumu par krāpšanu
      </Text>
      <TouchableOpacity
        style={styles.addBtn}
        onPress={() => navigation.navigate('ReportFraud')}
      >
        <Ionicons name="add-circle-outline" size={18} color="#fff" style={{ marginRight: 8 }} />
        <Text style={styles.addBtnText}>Ziņot par krāpšanu</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#7B1FA2" />

      {toast && <Toast type={toast.type} message={toast.message} onHide={() => setToast(null)} />}

      {/* Header */}
      <View style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Mani ziņojumi</Text>
          </View>

          {/* Stats */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{reports.length}</Text>
              <Text style={styles.statLabel}>Kopā</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{verified}</Text>
              <Text style={styles.statLabel}>Verificēti</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNum}>{pending}</Text>
              <Text style={styles.statLabel}>Gaida</Text>
            </View>
          </View>
        </SafeAreaView>
      </View>

      {/* Saturs */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#7B1FA2" />
          <Text style={styles.loadingText}>Ielādē ziņojumus...</Text>
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={reports.length === 0 ? styles.emptyListContent : { padding: 14 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={<EmptyState />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { backgroundColor: '#7B1FA2', paddingHorizontal: 16, paddingBottom: 20, paddingTop: 40 },
  headerRow: { flexDirection: 'row', alignItems: 'center', paddingTop: 8, marginBottom: 20 },
  backBtn: { marginRight: 14, padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 14, padding: 14 },
  statNum: { fontSize: 26, fontWeight: '800', color: '#fff' },
  statLabel: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: '#999', fontSize: 14 },

  emptyListContent: { flexGrow: 1, justifyContent: 'center' },
  emptyContainer: {
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 20,
  },
  emptyIconCircle: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: '#F3E5F5',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 20,
  },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: '#333', marginBottom: 10 },
  emptySubtitle: { fontSize: 14, color: '#999', textAlign: 'center', lineHeight: 21, marginBottom: 28 },
  addBtn: {
    backgroundColor: '#7B1FA2', borderRadius: 14,
    paddingHorizontal: 24, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center',
  },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  reportCard: {
    backgroundColor: '#fff', borderRadius: 14,
    padding: 16, marginBottom: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  cardTopRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  fraudType: { fontSize: 12, fontWeight: '700', color: '#7B1FA2' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  statusText: { fontSize: 11, fontWeight: '600' },
  amountText: { fontSize: 15, fontWeight: '800', color: '#CC0000', marginLeft: 'auto' },
  cardTitle: { fontSize: 15, fontWeight: '600', color: '#1a1a2e', lineHeight: 21, marginBottom: 10 },
  cardBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  dateText: { fontSize: 12, color: '#999' },
  viewsRow: { flexDirection: 'row', alignItems: 'center' },
  viewsText: { fontSize: 12, color: '#999' },
});