import * as SMS from 'expo-sms';
import { Vibration, Alert, Platform } from 'react-native';
import { Accelerometer } from 'expo-sensors';
import { locationService, LocationData } from './locationService';
import supabase from './supabase';

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
}

class SOSService {
  private shakeSubscription: any = null;
  private lastShakeTime: number = 0;
  private shakeCount: number = 0;
  private shakeThreshold: number = 1.8; // G-force threshold
  private isSOSActive: boolean = false;
  private onSOSTrigger: (() => void) | null = null;

  async sendSOS(userId: string, customMessage?: string): Promise<boolean> {
    try {
      const location = await locationService.getCurrentLocation();
      const contacts = await this.getEmergencyContacts(userId);

      if (contacts.length === 0) {
        Alert.alert(
          'No Emergency Contacts',
          'Please add emergency contacts before using SOS.',
          [{ text: 'OK' }]
        );
        return false;
      }

      const isAvailable = await SMS.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('SMS Not Available', 'SMS is not available on this device.');
        return false;
      }

      const message = this.buildSOSMessage(location, customMessage);
      const phoneNumbers = contacts.map((c) => c.phone);

      const { result } = await SMS.sendSMSAsync(phoneNumbers, message);

      if (result === 'sent' || result === 'unknown') {
        // Log SOS event in Supabase
        await this.logSOSEvent(userId, location);
        Vibration.vibrate([0, 200, 100, 200, 100, 200]);
        return true;
      }

      return false;
    } catch (error) {
      console.error('SOS send error:', error);
      return false;
    }
  }

  private buildSOSMessage(location: LocationData | null, customMessage?: string): string {
    const baseMessage = customMessage || '🚨 EMERGENCY SOS - I need help!';
    
    if (location) {
      const mapsLink = locationService.buildGoogleMapsLink(location);
      return `${baseMessage}\n\nMy current location:\n${mapsLink}\n\nLat: ${location.latitude.toFixed(6)}, Lng: ${location.longitude.toFixed(6)}\n\nSent via HerWay Safety App`;
    }

    return `${baseMessage}\n\nUnable to get location. Please contact me immediately.\n\nSent via HerWay Safety App`;
  }

  async getEmergencyContacts(userId: string): Promise<EmergencyContact[]> {
    try {
      const { data, error } = await supabase
        .from('emergency_contacts')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching contacts:', error);
      return [];
    }
  }

  async addEmergencyContact(
    userId: string,
    contact: Omit<EmergencyContact, 'id'>
  ): Promise<EmergencyContact | null> {
    try {
      const { data, error } = await supabase
        .from('emergency_contacts')
        .insert({ ...contact, user_id: userId })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error adding contact:', error);
      return null;
    }
  }

  async removeEmergencyContact(contactId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('emergency_contacts')
        .delete()
        .eq('id', contactId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error removing contact:', error);
      return false;
    }
  }

  private async logSOSEvent(userId: string, location: LocationData | null): Promise<void> {
    try {
      await supabase.from('sos_events').insert({
        user_id: userId,
        latitude: location?.latitude,
        longitude: location?.longitude,
        triggered_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error logging SOS event:', error);
    }
  }

  startShakeDetection(onTrigger: () => void): void {
    this.onSOSTrigger = onTrigger;
    this.shakeCount = 0;

    Accelerometer.setUpdateInterval(100);

    this.shakeSubscription = Accelerometer.addListener(({ x, y, z }) => {
      const totalForce = Math.sqrt(x * x + y * y + z * z);

      if (totalForce > this.shakeThreshold) {
        const now = Date.now();

        if (now - this.lastShakeTime < 2000) {
          this.shakeCount++;

          if (this.shakeCount >= 3) {
            this.shakeCount = 0;
            this.onSOSTrigger?.();
          }
        } else {
          this.shakeCount = 1;
        }

        this.lastShakeTime = now;
      }
    });
  }

  stopShakeDetection(): void {
    if (this.shakeSubscription) {
      this.shakeSubscription.remove();
      this.shakeSubscription = null;
    }
  }

  setSOSActive(active: boolean): void {
    this.isSOSActive = active;
  }

  isActive(): boolean {
    return this.isSOSActive;
  }
}

export const sosService = new SOSService();
export default sosService;
