export const Colors = {
  primary: '#FF6B9D',
  primaryDark: '#E8457A',
  primaryLight: '#FFB3CF',
  secondary: '#A855F7',
  secondaryLight: '#D8B4FE',
  accent: '#FF8C42',
  
  background: '#FAFAFA',
  surface: '#FFFFFF',
  surfaceVariant: '#FFF0F6',
  
  text: '#1A1A2E',
  textSecondary: '#6B7280',
  textLight: '#9CA3AF',
  
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
  
  border: '#F0E6EE',
  shadow: 'rgba(255, 107, 157, 0.15)',
  
  // Category colors
  cafe: '#8B5CF6',
  hotel: '#3B82F6',
  police: '#1D4ED8',
  hospital: '#EF4444',
  transport: '#F59E0B',
  shopping: '#10B981',
  other: '#FF6B9D',
  
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
};

export const Typography = {
  h1: { fontSize: 32, fontWeight: '700' as const, letterSpacing: -0.5 },
  h2: { fontSize: 24, fontWeight: '700' as const, letterSpacing: -0.3 },
  h3: { fontSize: 20, fontWeight: '600' as const },
  h4: { fontSize: 18, fontWeight: '600' as const },
  body: { fontSize: 16, fontWeight: '400' as const },
  bodySmall: { fontSize: 14, fontWeight: '400' as const },
  caption: { fontSize: 12, fontWeight: '400' as const },
  button: { fontSize: 16, fontWeight: '600' as const, letterSpacing: 0.5 },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
};

export const Shadow = {
  soft: {
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
};

export const MD3Theme = {
  colors: {
    primary: Colors.primary,
    onPrimary: Colors.white,
    primaryContainer: Colors.primaryLight,
    onPrimaryContainer: Colors.primaryDark,
    secondary: Colors.secondary,
    onSecondary: Colors.white,
    background: Colors.background,
    onBackground: Colors.text,
    surface: Colors.surface,
    onSurface: Colors.text,
    outline: Colors.border,
    error: Colors.error,
    onError: Colors.white,
  },
};
