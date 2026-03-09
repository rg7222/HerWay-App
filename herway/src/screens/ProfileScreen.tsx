import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Switch,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../hooks/useAuth';
import { Colors, Typography, Spacing, BorderRadius, Shadow } from '../constants/theme';

export default function ProfileScreen() {
  const { user, profile, signOut } = useAuth();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [shakeSOSEnabled, setShakeSOSEnabled] = useState(false);

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  const menuItems = [
    { icon: 'account-edit-outline', label: 'Edit Profile', action: () => Alert.alert('Coming Soon', 'Profile editing coming in next version.') },
    { icon: 'bell-outline', label: 'Notifications', action: () => {}, toggle: true, value: notificationsEnabled, onToggle: setNotificationsEnabled },
    { icon: 'vibrate', label: 'Shake-to-SOS', action: () => {}, toggle: true, value: shakeSOSEnabled, onToggle: setShakeSOSEnabled },
    { icon: 'shield-account-outline', label: 'Privacy Settings', action: () => Alert.alert('Privacy', 'Privacy settings coming soon.') },
    { icon: 'help-circle-outline', label: 'Help & Support', action: () => Alert.alert('Support', 'Email us at support@herway.app') },
    { icon: 'information-outline', label: 'About HerWay', action: () => Alert.alert('About', 'HerWay v1.0\nBuilt for women, by women.\n\n🌍 Making the world safer for solo female travelers.') },
  ];

  const stats = [
    { label: 'Safe Places Reviewed', value: '0', icon: '📍' },
    { label: 'Travel Connections', value: '0', icon: '👯' },
    { label: 'SOS Events', value: '0', icon: '🛡️' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Profile Header */}
      <LinearGradient
        colors={[Colors.primary, Colors.secondary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.avatarContainer}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {profile?.full_name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || '?'}
            </Text>
          </View>
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedIcon}>♀</Text>
          </View>
        </View>

        <Text style={styles.name}>{profile?.full_name || 'Traveler'}</Text>
        <Text style={styles.email}>{user?.email}</Text>

        {profile?.home_city && (
          <Text style={styles.homeCity}>📍 {profile.home_city}</Text>
        )}

        <View style={styles.verifiedPill}>
          <Text style={styles.verifiedPillText}>✓ Verified Female Traveler</Text>
        </View>
      </LinearGradient>

      {/* Stats */}
      <View style={styles.statsContainer}>
        {stats.map((stat) => (
          <View key={stat.label} style={styles.statCard}>
            <Text style={styles.statIcon}>{stat.icon}</Text>
            <Text style={styles.statValue}>{stat.value}</Text>
            <Text style={styles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>

      {/* Bio */}
      {profile?.bio && (
        <View style={styles.bioCard}>
          <Text style={styles.bioText}>{profile.bio}</Text>
        </View>
      )}

      {/* Menu */}
      <View style={styles.menuCard}>
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={item.label}
            style={[styles.menuItem, index < menuItems.length - 1 && styles.menuItemBorder]}
            onPress={item.action}
            activeOpacity={item.toggle ? 1 : 0.7}
          >
            <View style={styles.menuLeft}>
              <View style={styles.menuIconContainer}>
                <MaterialCommunityIcons
                  name={item.icon as any}
                  size={20}
                  color={Colors.primary}
                />
              </View>
              <Text style={styles.menuLabel}>{item.label}</Text>
            </View>
            {item.toggle ? (
              <Switch
                value={item.value}
                onValueChange={item.onToggle}
                trackColor={{ false: Colors.border, true: Colors.primaryLight }}
                thumbColor={item.value ? Colors.primary : Colors.white}
              />
            ) : (
              <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.textLight} />
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* App tagline */}
      <View style={styles.taglineContainer}>
        <Text style={styles.taglineEmoji}>♀️</Text>
        <Text style={styles.tagline}>HerWay — Travel Fearlessly</Text>
        <Text style={styles.taglineSub}>Built with ❤️ for women, by women</Text>
      </View>

      {/* Sign Out */}
      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>

      {/* Emergency note */}
      <View style={styles.emergencyNote}>
        <Text style={styles.emergencyNoteTitle}>⚡ Emergency Services</Text>
        <Text style={styles.emergencyNoteText}>
          Always call local emergency services (911, 112, or your country's equivalent) in life-threatening situations.
          HerWay SOS is a supplemental tool, not a replacement for emergency services.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingBottom: 100 },
  header: {
    paddingTop: 70,
    paddingBottom: 32,
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  avatarContainer: { position: 'relative', marginBottom: 12 },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderWidth: 3,
    borderColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 38, color: Colors.white, fontWeight: '700' },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.success,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.white,
  },
  verifiedIcon: { color: Colors.white, fontSize: 14, fontWeight: '700' },
  name: { ...Typography.h3, color: Colors.white, fontWeight: '700' },
  email: { ...Typography.bodySmall, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  homeCity: { ...Typography.bodySmall, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  verifiedPill: {
    marginTop: 12,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: 16,
    paddingVertical: 5,
  },
  verifiedPillText: { ...Typography.caption, color: Colors.white, fontWeight: '600' },
  statsContainer: {
    flexDirection: 'row',
    padding: Spacing.lg,
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    alignItems: 'center',
    ...Shadow.medium,
  },
  statIcon: { fontSize: 24, marginBottom: 4 },
  statValue: { ...Typography.h3, color: Colors.primary, fontWeight: '700' },
  statLabel: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center', marginTop: 2 },
  bioCard: {
    marginHorizontal: Spacing.lg,
    backgroundColor: Colors.surfaceVariant,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  bioText: { ...Typography.body, color: Colors.text, lineHeight: 22 },
  menuCard: {
    margin: Spacing.lg,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    ...Shadow.medium,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  menuLeft: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  menuIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: { ...Typography.body, color: Colors.text },
  taglineContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  taglineEmoji: { fontSize: 36, marginBottom: 8 },
  tagline: { ...Typography.body, color: Colors.text, fontWeight: '600' },
  taglineSub: { ...Typography.bodySmall, color: Colors.textSecondary, marginTop: 4 },
  signOutButton: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 2,
    borderColor: Colors.error,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  signOutText: { ...Typography.body, color: Colors.error, fontWeight: '600' },
  emergencyNote: {
    marginHorizontal: Spacing.lg,
    padding: Spacing.md,
    backgroundColor: '#FEF2F2',
    borderRadius: BorderRadius.lg,
    borderLeftWidth: 3,
    borderLeftColor: Colors.error,
  },
  emergencyNoteTitle: { ...Typography.bodySmall, fontWeight: '700', color: Colors.error, marginBottom: 6 },
  emergencyNoteText: {
    ...Typography.caption,
    color: '#7F1D1D',
    lineHeight: 18,
  },
});
