import { Platform } from 'react-native';
import { smsLink } from '../utils/smsLink';

describe('smsLink', () => {
  const originalOS = Platform.OS;
  afterEach(() => { Platform.OS = originalOS; });

  it('uses & before body on iOS', () => {
    Platform.OS = 'ios';
    expect(smsLink('741741', 'HOME')).toBe('sms:741741&body=HOME');
  });

  it('uses ? before body on Android', () => {
    Platform.OS = 'android';
    expect(smsLink('741741', 'HOME')).toBe('sms:741741?body=HOME');
  });

  it('returns a plain sms link without a body', () => {
    Platform.OS = 'android';
    expect(smsLink('5551234')).toBe('sms:5551234');
  });
});
