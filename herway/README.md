# 🌍 HerWay — Women's Travel Safety & Community App

> **Built for a 4-day hackathon** | React Native + Expo + Supabase

A women-only travel safety and community platform with three core features: SOS emergency alerts, travel companion discovery, and a crowd-sourced safety map.

---

## ✨ Features

### 🆘 1. One-Tap SOS System
- **Triple-tap** the SOS button OR **shake your phone 3×** to trigger
- Sends SMS with live Google Maps location to all emergency contacts
- Uses `expo-sms` for SMS and `expo-location` for GPS
- Graceful permission handling on both iOS and Android
- Vibration feedback on activation
- SOS events logged to Supabase for audit trail

### 👯 2. Travel Companion Discovery
- Create a travel profile: destination, dates, travel style, budget
- Discover other women going to the same destination
- Filter by destination and travel style
- Send/accept connection requests
- **Real-time chat** via Supabase Realtime subscriptions
- Safety banner reminding users to meet in public places

### 🗺️ 3. Crowd-Sourced Safety Map
- Interactive map with custom markers (cafés, hotels, police, hospitals, etc.)
- 8 pre-populated sample safe places in New York for demo
- **Women-only reviews** (verified female users only)
- Tag-based reviews: "Well-lit", "Female staff", "Safe at night", etc.
- Category filtering with emoji-based filter chips
- Average safety rating (1–5 stars) updated on each review

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React Native + Expo SDK 51 |
| Navigation | React Navigation v6 (Bottom Tabs + Native Stack) |
| UI Components | React Native Paper (MD3) |
| Backend | Supabase (Auth + PostgreSQL + Realtime) |
| Maps | react-native-maps |
| Location | expo-location |
| SMS | expo-sms |
| Motion | expo-sensors (Accelerometer) |
| Storage | AsyncStorage (session persistence) |
| Gradients | expo-linear-gradient |

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- Expo Go app on your phone

### 1. Clone & Install
```bash
git clone <repo-url>
cd herway
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run `supabase_schema.sql`
3. Copy your project URL and anon key from **Settings → API**

### 3. Configure Environment
```bash
cp .env.example .env
# Edit .env with your Supabase credentials
```

### 4. Run the App
```bash
npx expo start
```
Scan the QR code with Expo Go (iOS) or the Camera app (Android).

---

## 🧪 Testing SOS Feature

**⚠️ Must test on real device** (not simulator — SMS won't work)

1. Sign up and go to the **Safety tab**
2. Add an emergency contact with a real phone number
3. Enable location permissions when prompted
4. **Test triple-tap**: Tap the SOS button 3 times within 2 seconds
5. **Test shake**: Enable shake detection → shake phone vigorously 3× in quick succession
6. Confirm the SMS arrives with a Google Maps link

---

## 📊 Supabase Schema Overview

```
profiles           ← User accounts (linked to auth.users)
emergency_contacts ← SOS recipients (per user)
sos_events         ← Audit log of SOS triggers
safe_places        ← Crowd-sourced safe locations
place_reviews      ← Women-only reviews
travel_profiles    ← Trip listings for companion discovery
connections        ← Friend/companion requests
messages           ← Real-time chat (Realtime enabled)
```

All tables have **Row Level Security (RLS)** enabled.

---

## 🔒 Security & Privacy

- **Women-only reviews**: Enforced via `is_female_verified` on profiles (self-declaration for hackathon)
- **RLS policies**: Users can only access their own emergency contacts, SOS logs, etc.
- **Realtime chat**: Messages only accessible to connection participants
- **No public profiles**: All data requires authentication to access

---

## 📱 Demo Account

For judging/demo purposes:
- **Email**: demo@herway.app
- **Password**: herway2024

---

## 🗺️ Sample Safe Places

The app pre-populates 8 sample locations in New York City for demo:
- Luna Café (☕ café)
- The Meridian Hotel (🏨 hotel)
- Midtown Police Precinct (👮 police)
- Central Park Medical Center (🏥 hospital)
- Blossoms Wellness Spa (⭐ other)
- Grand Central Station (🚇 transport)
- The Sanctuary Bookstore & Café (☕ café)
- Macy's Herald Square (🛍️ shopping)

---

## 🗂️ Project Structure

```
herway/
├── App.tsx                    ← Root: navigation + providers
├── app.config.ts              ← Expo config with permissions
├── supabase_schema.sql        ← Full DB schema (run in Supabase SQL Editor)
├── .env.example               ← Environment variables template
└── src/
    ├── screens/
    │   ├── LoginScreen.tsx
    │   ├── SignUpScreen.tsx
    │   ├── SOSScreen.tsx          ← Feature 1: SOS
    │   ├── SafetyMapScreen.tsx    ← Feature 3: Safety Map
    │   ├── TravelCompanionsScreen.tsx ← Feature 2: Companions
    │   ├── ChatScreen.tsx         ← Real-time chat
    │   └── ProfileScreen.tsx
    ├── services/
    │   ├── supabase.ts            ← Supabase client
    │   ├── authService.ts         ← Auth (signIn/signUp/profile)
    │   ├── sosService.ts          ← SOS + emergency contacts
    │   ├── locationService.ts     ← GPS location
    │   ├── safePlacesService.ts   ← Map places + reviews
    │   └── travelCompanionService.ts ← Profiles + connections + chat
    ├── hooks/
    │   └── useAuth.tsx            ← Auth context provider
    └── constants/
        └── theme.ts               ← Colors, typography, spacing
```

---

## 🚢 Deployment

### Expo QR Code (Hackathon Demo)
```bash
npx expo start --tunnel
```
Share the QR code for instant demo on any device.

### EAS Build (Production APK/IPA)
```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

---

## ⚠️ Known Limitations (Hackathon Scope)

- Female verification is self-declaration only (production would need ID verification)
- SMS requires real device (simulators can't send SMS)
- Google Maps API key needed for Android production builds
- Push notifications require EAS build (not Expo Go)
- Background location for continuous SOS monitoring requires native build

---

## 📝 License

MIT — Built for hackathon purposes. 

**HerWay — Travel Fearlessly** 🌍♀️
