import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, FlatList, SafeAreaView,
  StatusBar, ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { db } from '../firebase/config';

const FILTERS = ['Visi', 'Internets', 'Telefons', 'SMS', 'E-pasts'];

const FILTER_MAP = {
  'Internets': 'Krāpšana internetā',
  'Telefons': 'Telefona krāpšana',
  'SMS': 'SMS krāpšana',
  'E-pasts': 'E-pasta krāpšana',
};

const TYPE_ICONS = {
  'Krāpšana internetā': { icon: 'globe-outline', color: '#CC0000' },
  'Telefona krāpšana': { icon: 'call-outline', color: '#CC0000' },
  'SMS krāpšana': { icon: 'call-outline', color: '#CC0000' },
  'E-pasta krāpšana': { icon: 'mail-outline', color: '#CC0000' },
  'Investīciju krāpšana': { icon: 'trending-up-outline', color: '#CC0000' },
};

export default function AllReports({ navigation }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('Visi');
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    let q;
    if (activeFilter !== 'Visi' && FILTER_MAP[activeFilter]) {
      q = query(
        collection(db, 'reports'),
        where('fraudType', '==', FILTER_MAP[activeFilter]),
        orderBy('createdAt', 'desc')
      );
    } else {
      q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'));
    }

    const unsub = onSnapshot(q, (snap) => {
      setReports(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [activeFilter]);

  const filtered = reports.filter(r => {
    if (!searchText) return true;
    const s = searchText.toLowerCase();
    return (
      (r.description || '').toLowerCase().includes(s) ||
      (r.phone || '').toLowerCase().includes(s) ||
      (r.email || '').toLowerCase().includes(s) ||
      (r.fraudsterName || '').toLowerCase().includes(s)
    );
  });

  const formatDate = (ts) => {
    if (!ts) return '';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    return `${d.getDate().toString().padStart(2, '0')}.${(d.getMonth() + 1).toString().padStart(2, '0')}.${d.getFullYear()}`;
  };

  const renderItem = ({ item }) => {
    const typeInfo = TYPE_ICONS[item.fraudType] || { icon: 'alert-circle-outline', color: '#CC0000' };
    const contact = item.phone || item.email || item.fraudsterName || '';

    return (
      <TouchableOpacity
        style={styles.reportCard}
        onPress={() => navigation.navigate('SingleReport', { reportId: item.id })}
      >
        <View style={styles.cardLeft}>
          <View style={styles.iconCircle}>
            <Ionicons name={typeInfo.icon} size={22} color={typeInfo.color} />
          </View>
        </View>
        <View style={styles.cardContent}>
          <View style={styles.cardTopRow}>
            <Text style={styles.fraudType}>{item.fraudType}</Text>
            {item.status === 'verified' && (
              <View style={styles.verifiedBadge}>
                <Ionicons name="checkmark-circle" size={12} color="#2E7D32" />
                <Text style={styles.verifiedText}> verificēts</Text>
              </View>
            )}
            {item.reportCount > 0 && (
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{item.reportCount || 1} ziņojumi</Text>
              </View>
            )}
          </View>
          <Text style={styles.cardTitle} numberOfLines={2}>{item.description}</Text>
          <View style={styles.cardBottomRow}>
            {contact !== '' && (
              <Text style={styles.contactText} numberOfLines={1}>{contact}</Text>
            )}
            <View style={styles.spacer} />
            {item.amount > 0 && (
              <Text style={styles.amountText}>€{item.amount.toLocaleString()}</Text>
            )}
            <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1565C0" />

      {/* Header */}
      <View style={styles.header}>
        <SafeAreaView>
          <View style={styles.headerRow}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Ziņojumu saraksts</Text>
          </View>

          {/* Search */}
          <View style={styles.searchContainer}>
            <Ionicons name="search-outline" size={20} color="rgba(255,255,255,0.7)" style={{ marginRight: 10 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Meklēt pēc kontaktiem..."
              placeholderTextColor="rgba(255,255,255,0.6)"
              value={searchText}
              onChangeText={setSearchText}
            />
          </View>

          {/* Filter tabs */}
          <View style={styles.filtersRow}>
            {FILTERS.map((f) => (
              <TouchableOpacity
                key={f}
                style={[styles.filterChip, activeFilter === f && styles.filterChipActive]}
                onPress={() => setActiveFilter(f)}
              >
                <Text style={[styles.filterText, activeFilter === f && styles.filterTextActive]}>
                  {f}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </SafeAreaView>
      </View>

      {/* Count */}
      <View style={styles.countRow}>
        <Ionicons name="filter-outline" size={16} color="#666" style={{ marginRight: 6 }} />
        <Text style={styles.countText2}>Kopā ziņojumi</Text>
        <View style={styles.spacer} />
        <Text style={styles.countNumber}>{filtered.length}</Text>
      </View>

      {/* List */}
      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color="#1565C0" size="large" />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 12 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="document-outline" size={48} color="#ccc" />
              <Text style={styles.emptyText}>Nav ziņojumu</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#1565C0',
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 40,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    marginBottom: 14,
  },
  backBtn: {
    marginRight: 14,
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 15,
  },
  filtersRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  filterChipActive: {
    backgroundColor: '#fff',
  },
  filterText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#1565C0',
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    marginBottom: 4,
  },
  countText2: {
    fontSize: 14,
    color: '#666',
  },
  countNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333',
  },
  spacer: {
    flex: 1,
  },
  reportCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardLeft: {
    marginRight: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFE5E5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContent: {
    flex: 1,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  fraudType: {
    fontSize: 12,
    fontWeight: '700',
    color: '#CC0000',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 20,
  },
  verifiedText: {
    fontSize: 11,
    color: '#2E7D32',
    fontWeight: '600',
  },
  countBadge: {
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
    marginLeft: 'auto',
  },
  countText: {
    fontSize: 11,
    color: '#666',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a2e',
    lineHeight: 20,
    marginBottom: 8,
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactText: {
    fontSize: 12,
    color: '#666',
    flex: 1,
  },
  amountText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#CC0000',
    marginRight: 8,
  },
  dateText: {
    fontSize: 12,
    color: '#999',
  },
  empty: {
    alignItems: 'center',
    paddingTop: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    marginTop: 12,
  },
});