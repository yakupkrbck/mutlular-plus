import { Capacitor } from '@capacitor/core';

/** Ziyaretçinin hangi ortamdan geldiği: bildirim izninin sorulabilirliğini ve oranını açıklar. */
export type Ortam = 'app' | 'iab' | 'ios' | 'ios-pwa' | 'firefox' | 'chrome' | 'diger';

export const ORTAM_ETIKET: Record<string, string> = {
  app: 'Android uygulaması',
  iab: 'Uygulama içi tarayıcı (Instagram, WhatsApp, Facebook…)',
  ios: 'iPhone Safari (ana ekrana eklenmemiş)',
  'ios-pwa': 'iPhone ana ekran uygulaması',
  firefox: 'Firefox',
  chrome: 'Chrome / Samsung / Edge',
  diger: 'Diğer',
};

export function ortamTespit(): Ortam {
  try {
    if (Capacitor.isNativePlatform()) return 'app';
    const ua = navigator.userAgent || '';
    if (/FBAN|FBAV|FB_IAB|Instagram|WhatsApp|TikTok|musical_ly|Snapchat|Twitter|Telegram|Line\/|; wv\)/i.test(ua)) return 'iab';
    if (/iPhone|iPad|iPod/i.test(ua)) {
      const standalone = (navigator as any).standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;
      return standalone ? 'ios-pwa' : 'ios';
    }
    if (/Firefox|FxiOS/i.test(ua)) return 'firefox';
    if (/Chrome|CriOS|SamsungBrowser|EdgA?/i.test(ua)) return 'chrome';
  } catch {}
  return 'diger';
}

/** Gesture (dokunma) olmadan izin penceresi ancak Chrome ailesinde ve uygulamada çıkar. */
export const otomatikIzinPenceresiUygun = (o: Ortam = ortamTespit()): boolean => o === 'app' || o === 'chrome';
