import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { PaperProvider, MD3LightTheme } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider, useAuth } from './src/hooks/useAuth';
import LoginScreen from './src/screens/LoginScreen';
import SignUpScreen from './src/screens/SignUpScreen';
import SOSScreen from './src/screens/SOSScreen';
import SafetyMapScreen from './src/screens/SafetyMapScreen';
import TravelCompanionsScreen from './src/screens/TravelCompanionsScreen';
import ChatScreen from './src/screens/ChatScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import { Colors, MD3Theme } from './src/constants/theme';
import { Connection } from './src/services/travelCompanionService';

const Tab = createBottomTabNavigator();

const paperTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    ...MD3Theme.colors,
  },
};

type AuthScreen = 'login' | 'signup';

function AuthNavigator() {
  const [screen, setScreen] = useState<AuthScreen>('login');

  if (screen === 'login') {
    return <LoginScreen onNavigateToSignUp={() => setScreen('signup')} />;
  }
  return <SignUpScreen onNavigateToLogin={() => setScreen('login')} />;
}

function SOSTabIcon({ color, focused }: { color: string; focused: boolean }) {
  return (
    <View style={[tabStyles.sosTab, focused && tabStyles.sosTabFocused]}>
      <Text style={tabStyles.sosEmoji}>🆘</Text>
    </View>
  );
}

function CompanionsScreenWrapper() {
  const [activeChat, setActiveChat] = useState<Connection | null>(null);

  if (activeChat) {
    return <ChatScreen connection={activeChat} onBack={() => setActiveChat(null)} />;
  }

  return <TravelCompanionsScreen onOpenChat={(conn) => setActiveChat(conn)} />;
}

function MainApp() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          borderTopWidth: 1,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 8,
          height: Platform.OS === 'ios' ? 88 : 64,
        },
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textLight,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginTop: 2,
        },
      })}
    >
      <Tab.Screen
        name="SOS"
        component={SOSScreen}
        options={{
          tabBarLabel: 'Safety',
          tabBarIcon: ({ color, focused }) => <SOSTabIcon color={color} focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Map"
        component={SafetyMapScreen}
        options={{
          tabBarLabel: 'Safe Places',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'map-marker' : 'map-marker-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Companions"
        component={CompanionsScreenWrapper}
        options={{
          tabBarLabel: 'Companions',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'account-group' : 'account-group-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, focused }) => (
            <MaterialCommunityIcons
              name={focused ? 'account-circle' : 'account-circle-outline'}
              size={24}
              color={color}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background }}>
        <LinearGradient
          colors={[Colors.primary, Colors.secondary]}
          style={{ width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text style={{ fontSize: 40 }}>♀️</Text>
        </LinearGradient>
        <Text style={{ marginTop: 16, fontSize: 24, fontWeight: '700', color: Colors.primary }}>HerWay</Text>
      </View>
    );
  }

  return user ? <MainApp /> : <AuthNavigator />;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <PaperProvider theme={paperTheme}>
        <NavigationContainer>
          <AuthProvider>
            <StatusBar style="light" />
            <AppContent />
          </AuthProvider>
        </NavigationContainer>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

const tabStyles = StyleSheet.create({
  sosTab: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosTabFocused: {
    backgroundColor: Colors.surfaceVariant,
  },
  sosEmoji: { fontSize: 22 },
});
