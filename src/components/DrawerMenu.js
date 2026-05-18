import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet,
  SafeAreaView, Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase/config';

const menuItems = [
  { icon: 'home-outline', label: 'Sākums', screen: 'Home' },
  { icon: 'warning-outline', label: 'Ziņot par krāpšanu', screen: 'ReportFraud' },
  { icon: 'document-text-outline', label: 'Ziņojumu saraksts', screen: 'AllReports' },
  { icon: 'chatbubble-outline', label: 'Mani ziņojumi', screen: 'MyReports' },
  { icon: 'shield-outline', label: 'Drošības padomi', screen: 'SafetyTips' },
];

export default function DrawerMenu({ navigation, onClose, user }) {
  const handleLogout = () => {
    Alert.alert('Izlogoties', 'Vai tiešām vēlaties izlogoties?', [
      { text: 'Atcelt', style: 'cancel' },
      {
        text: 'Izlogoties',
        style: 'destructive',
        onPress: async () => {
          await signOut(auth);
          onClose();
        },
      },
    ]);
  };

  const navigate = (screen) => {
    onClose();
    setTimeout(() => navigation.navigate(screen), 300);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.userRow}>
          <View style={styles.avatar}>
            <Ionicons name="person" size={26} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.userName}>{user?.displayName || 'Lietotājs'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'lietotajs@example.com'}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Menu items */}
      <View style={styles.menuItems}>
        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.screen}
            style={styles.menuItem}
            onPress={() => navigate(item.screen)}
          >
            <Ionicons name={item.icon} size={22} color="#333" style={styles.menuIcon} />
            <Text style={styles.menuLabel}>{item.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Logout */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#fff" style={{ marginRight: 10 }} />
          <Text style={styles.logoutText}>Izlogoties</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingBottom: 30,
  },
  header: {
    backgroundColor: '#CC0000',
    paddingHorizontal: 20,
    paddingVertical: 20,
    paddingTop: 45,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  userEmail: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  menuItems: {
    flex: 1,
    paddingTop: 12,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  menuIcon: {
    marginRight: 16,
  },
  menuLabel: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  footer: {
    padding: 20,
    paddingBottom: 30,
  },
  logoutBtn: {
    backgroundColor: '#CC0000',
    borderRadius: 12,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
});