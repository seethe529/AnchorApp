import { Platform } from 'react-native';

// Builds an sms: link with a pre-filled message.
// iOS expects "sms:NUMBER&body=TEXT"; Android expects "sms:NUMBER?body=TEXT".
// Using the iOS format on Android can put the wrong recipient in the message.
export function smsLink(number, body) {
  if (!body) return `sms:${number}`;
  const separator = Platform.OS === 'ios' ? '&' : '?';
  return `sms:${number}${separator}body=${encodeURIComponent(body)}`;
}
