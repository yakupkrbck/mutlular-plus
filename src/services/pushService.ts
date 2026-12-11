import { Capacitor } from '@capacitor/core';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { app, auth } from '../firebase';
import { API_BASE } from '../config/api';
import { FCM_VAPID_KEY } from '../config/push';
import {
  getAndroidNotificationPermission,
  requestAndroidNotificationPermission,
  registerAndroidServiceWorker,
  sendAndroidAppNotification,
} from './androidNotificationService';

// Gerçek push (FCM): cihaz jetonu Worker'a gönderilir, Worker cihazı "tum" konusuna abone eder.
// Yönetici bildirim gönderince Worker tek istekle bu konuya yollar ve tüm cihazlara ulaşır.

export type PushResult = {
  ok: boolean;
  reason?: 'unsupported' | 'not_configured' | 'denied' | 'dismissed' | 'no_token' | 'register_failed' | 'native_error' | 'timeout' | 'login_required';
  detail?: string;
};

const TOKEN_KEY = 'mp_fcm_token';

const ANON_TS_KEY = 'mp_fcm_anon_ts';

/**
 * Üye olmayan ziyaretçinin cihazını kaydeder (Worker'da /api/push/register-anon uç noktası gerekir).
 * Aynı jeton 7 günde bir yeniden bildirilir; uç nokta yoksa/başarısızsa sessizce hata döner ve sonraki açılışta tekrar denenir.
 */
async function registerAnon(token: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const son = Number(localStorage.getItem(ANON_TS_KEY) || 0);
    if (localStorage.getItem(TOKEN_KEY) === token && Date.now() - son < 7 * 24 * 60 * 60 * 1000) return { ok: true };
  } catch {}
  let vid = '';
  try {
    vid = localStorage.getItem('mp_vid') || '';
  } catch {}
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/push/register-anon`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, vid, platform: Capacitor.getPlatform() }),
    });
  } catch {
    return { ok: false, error: 'Sunucuya ulaşılamadı' };
  }
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) return { ok: false, error: json.error || `HTTP ${res.status}` };
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(ANON_TS_KEY, String(Date.now()));
  } catch {}
  return { ok: true };
}

async function registerWithWorker(token: string, removeFields: string[] = []): Promise<{ ok: boolean; error?: string }> {
  const user = auth.currentUser;
  if (!user) return registerAnon(token);
  const idToken = await user.getIdToken();
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/push/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ token, removeFields, platform: Capacitor.getPlatform() }),
    });
  } catch {
    return { ok: false, error: 'Sunucuya ulaşılamadı' };
  }
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) return { ok: false, error: json.error || `HTTP ${res.status}` };
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {}
  return { ok: true };
}

let clickListenerAdded = false;

// Android uygulaması: bildirime dokunma dinleyicisi GİRİŞ BEKLEMEDEN, uygulama açılır açılmaz kurulmalı
// (uygulama kapalıyken bildirime dokunulursa olay, dinleyici eklenince iletilir).
export async function initNativePushClickListener(): Promise<void> {
  if (clickListenerAdded || !Capacitor.isNativePlatform()) return;
  clickListenerAdded = true;
  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');
    // Android: yüksek öncelikli bildirim kanalı (AndroidManifest'teki varsayılan kanal kimliği: "genel")
    if (Capacitor.getPlatform() === 'android') {
      await PushNotifications.createChannel({
        id: 'genel',
        name: 'Haberler ve Duyurular',
        description: 'Son dakika haberleri, kesintiler ve duyurular',
        importance: 4,
        visibility: 1,
        vibration: true,
      }).catch(() => {});
    }
    await PushNotifications.addListener('pushNotificationActionPerformed', (a) => {
      const n: any = (a as any)?.notification || {};
      const detail = { ...(n.data || {}), title: n.title, body: n.body };
      window.dispatchEvent(new CustomEvent('mp-notification-click', { detail }));
    });
  } catch {
    clickListenerAdded = false;
  }
}

let nativeListenersAdded = false;
let nativePending: ((r: PushResult) => void) | null = null;

async function enableNative(): Promise<PushResult> {
  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');
    const perm = await PushNotifications.requestPermissions();
    if (perm.receive !== 'granted') return { ok: false, reason: 'denied' };

    // Dinleyiciler yalnızca BİR kez eklenir (eskiden her çağrıda yenisi ekleniyor, Worker'a çoklu kayıt gidiyordu)
    if (!nativeListenersAdded) {
      nativeListenersAdded = true;
      // Uygulama açıkken gelen bildirimi uygulama içi uyarı olarak göster
      PushNotifications.addListener('pushNotificationReceived', (n) => {
        const dd: any = (n as any).data || {};
        sendAndroidAppNotification({
          title: n.title || 'Mutlular Plus',
          body: n.body || '',
          type: 'duyuru',
          actionTab: dd.actionTab,
          subTab: dd.subTab,
          relatedId: dd.relatedId,
        });
      });
      // Jeton her geldiğinde (ilk kayıt ya da FCM'in yenilemesi) Worker'a bildirilir
      PushNotifications.addListener('registration', async (t) => {
        const r = await registerWithWorker(t.value);
        const cb = nativePending;
        nativePending = null;
        cb?.(r.ok ? { ok: true } : { ok: false, reason: 'register_failed', detail: r.error });
      });
      PushNotifications.addListener('registrationError', (e) => {
        const cb = nativePending;
        nativePending = null;
        cb?.({ ok: false, reason: 'native_error', detail: String((e as any)?.error || '') });
      });
    }

    return await new Promise<PushResult>((resolve) => {
      let done = false;
      const finish = (r: PushResult) => {
        if (done) return;
        done = true;
        if (nativePending === finish) nativePending = null;
        resolve(r);
      };
      nativePending = finish;
      PushNotifications.register();
      setTimeout(() => finish({ ok: false, reason: 'timeout' }), 12000);
    });
  } catch (e: any) {
    return { ok: false, reason: 'native_error', detail: e?.message };
  }
}

async function webToken(): Promise<PushResult> {
  if (!(await isSupported())) return { ok: false, reason: 'unsupported' };
  if (!FCM_VAPID_KEY) return { ok: false, reason: 'not_configured' };
  const reg = (await registerAndroidServiceWorker()) || (await navigator.serviceWorker.ready);
  await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app), { vapidKey: FCM_VAPID_KEY, serviceWorkerRegistration: reg });
  if (!token) return { ok: false, reason: 'no_token' };
  const r = await registerWithWorker(token);
  return r.ok ? { ok: true } : { ok: false, reason: 'register_failed', detail: r.error };
}

/** İzin ister (kullanıcı dokunuşuyla çağrılmalı), cihazı kaydeder. */
export async function enablePush(): Promise<PushResult> {
  if (Capacitor.isNativePlatform()) return enableNative();
  const perm = await requestAndroidNotificationPermission();
  if (perm === 'unsupported') return { ok: false, reason: 'unsupported' };
  if (perm !== 'granted') return { ok: false, reason: perm === 'denied' ? 'denied' : 'dismissed' };
  try {
    return await webToken();
  } catch (e: any) {
    return { ok: false, reason: 'no_token', detail: e?.message };
  }
}

export type NotifState = 'granted' | 'prompt' | 'denied' | 'unsupported';

/** Bildirim izninin durumu. Yerel uygulamada (WebView) Notification API yoktur; eklentiden okunur. */
export async function getNotificationState(): Promise<NotifState> {
  if (Capacitor.isNativePlatform()) {
    try {
      const { PushNotifications } = await import('@capacitor/push-notifications');
      const p = await PushNotifications.checkPermissions();
      return p.receive === 'granted' ? 'granted' : p.receive === 'denied' ? 'denied' : 'prompt';
    } catch {
      return 'unsupported';
    }
  }
  const s = getAndroidNotificationPermission();
  return s === 'granted' ? 'granted' : s === 'denied' ? 'denied' : s === 'unsupported' ? 'unsupported' : 'prompt';
}

/**
 * Bildirim iznini ister. Giriş GEREKMEZ (ilk açılışta sorulabilsin diye).
 * Giriş yapılmışsa cihaz hemen Worker'a kaydedilir; yapılmamışsa giriş sonrası refreshPushIfGranted kaydeder.
 */
export async function askNotificationPermission(): Promise<PushResult> {
  // Üye olmayan ziyaretçi de izin verince cihazı kaydedilir (enablePush anonim kaydı kendisi yapar)
  return enablePush();
}

/** İzin zaten verilmişse sessizce yeniler (jetonlar zamanla değişebilir). */
export async function refreshPushIfGranted(): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { PushNotifications } = await import('@capacitor/push-notifications');
      const p = await PushNotifications.checkPermissions();
      if (p.receive === 'granted') await enableNative();
      return;
    }
    if (getAndroidNotificationPermission() === 'granted') await webToken();
  } catch (e) {
    console.warn('[push] yenilenemedi', e);
  }
}

/** Yönetici: tüm cihazlara bildirim gönderir (Worker yetkiyi doğrular). */
export interface BroadcastOptions {
  /** Bildirim türü (simge/etiket): haber, duyuru, ilan, vefat, kesinti… */
  notifType?: string;
  badgeText?: string;
  sender?: string;
  /** Aynı kimlikle tekrar gönderimi engeller (çift tıklama koruması) */
  dedupId?: string;
  /** Acil: cihazda daha kısa süre bekler (6 saat) */
  urgent?: boolean;
}

export interface BroadcastResult {
  ok: boolean;
  error?: string;
  id?: string;
  hedefCihaz?: number;
  hedefKullanici?: number;
  duplicate?: boolean;
}

export async function sendBroadcastPush(
  title: string,
  body: string,
  actionTab = 'profil',
  relatedId?: string,
  subTab?: string,
  opts: BroadcastOptions = {}
): Promise<BroadcastResult> {
  const user = auth.currentUser;
  if (!user) return { ok: false, error: 'Giriş gerekli' };
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(`${API_BASE}/api/push/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ title, body, actionTab, relatedId, subTab, ...opts }),
    });
    const json: any = await res.json().catch(() => ({}));
    if (res.status === 503) return { ok: false, error: 'Bildirim sunucusu henüz yapılandırılmadı.' };
    if (!res.ok || !json.success) return { ok: false, error: json.error || `HTTP ${res.status}`, id: json.id };
    return { ok: true, id: json.id, hedefCihaz: json.hedefCihaz, hedefKullanici: json.hedefKullanici, duplicate: !!json.duplicate };
  } catch {
    return { ok: false, error: 'Sunucuya ulaşılamadı.' };
  }
}

export interface CihazOzeti {
  toplam: number;
  aktif7: number;
  aktif30: number;
  aktif45: number;
  uyeli: number;
  uyesiz: number;
  android: number;
  ios: number;
  web: number;
  bilinmiyor: number;
  kullanici: number;
  sinirda?: number;
}

/** Worker'daki gerçek kayıtlı cihaz sayıları (bildirim gönderilebilen cihazlar). Yönetim paneli için. */
export async function getPushDeviceSummary(): Promise<{ ok: boolean; ozet?: CihazOzeti; error?: string }> {
  const user = auth.currentUser;
  if (!user) return { ok: false, error: 'Giriş gerekli' };
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(`${API_BASE}/api/push/cihaz-ozeti`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: '{}',
    });
    if (res.status === 404) return { ok: false, error: 'Worker güncel değil (cihaz-ozeti uç noktası yok).' };
    const json: any = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) return { ok: false, error: json.error || `HTTP ${res.status}` };
    return { ok: true, ozet: json.ozet as CihazOzeti };
  } catch {
    return { ok: false, error: 'Sunucuya ulaşılamadı.' };
  }
}

export interface UserPushRow {
  uid: string;
  ok: boolean;
  cihaz: number;
  hata?: string;
}

/** Seçilen kullanıcılara özel bildirim (yalnızca yönetici). Dokununca actionTab/relatedId'ye yönlendirir. */
export async function sendUserPush(
  uids: string[],
  title: string,
  body: string,
  actionTab = 'bildirimler',
  relatedId?: string,
  subTab?: string
): Promise<{ ok: boolean; error?: string; sonuc?: UserPushRow[] }> {
  const user = auth.currentUser;
  if (!user) return { ok: false, error: 'Giriş gerekli' };
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(`${API_BASE}/api/push/send-user`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ uids, title, body, actionTab, relatedId, subTab }),
    });
    const json: any = await res.json().catch(() => ({}));
    if (res.status === 404) return { ok: false, error: 'Sunucuda özel bildirim uç noktası yok. Worker güncel mi?' };
    if (!res.ok || !json.success) return { ok: false, error: json.error || `HTTP ${res.status}` };
    return { ok: true, sonuc: Array.isArray(json.sonuc) ? json.sonuc : [] };
  } catch {
    return { ok: false, error: 'Sunucuya ulaşılamadı.' };
  }
}

/** Rol / hizmet alanı değişince konu aboneliklerini yeniler (yeni jeton almadan). */
export async function resyncPushTopics(removedFields: string[] = []): Promise<void> {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token || !auth.currentUser) return;
    await registerWithWorker(token, removedFields);
  } catch {}
}

/** Çıkış yaparken: bu cihazı kişiye özel / yönetim / usta konularından çıkarır (herkese açık duyurular sürer). */
export async function unregisterPush(): Promise<void> {
  const user = auth.currentUser;
  const token = (() => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  })();
  if (!user || !token) return;
  try {
    const idToken = await user.getIdToken();
    await fetch(`${API_BASE}/api/push/unregister`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ token }),
    });
  } catch {}
}

/**
 * Olay bildirimi: "ne oldu"yu sunucuya bildirir; alıcıları ve içeriği sunucu KENDİSİ belirler
 * (talep → o alandaki ustalar, teklif → talep sahibi, onay bekleyen kayıt → yönetim, vb.).
 * Sonuç beklenmez; başarısız olursa kullanıcı akışı etkilenmez.
 */
export async function notifyEvent(
  type: string,
  payload: Record<string, unknown> = {}
): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
  const user = auth.currentUser;
  if (!user) return { ok: false, error: 'Giriş gerekli' };
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(`${API_BASE}/api/push/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ type, ...payload }),
    });
    const json: any = await res.json().catch(() => ({}));
    if (res.status === 503) return { ok: false, error: 'Bildirim sunucusu henüz yapılandırılmadı.' };
    if (!res.ok || !json.success) return { ok: false, error: json.error || `HTTP ${res.status}` };
    return { ok: true, skipped: !!json.skipped };
  } catch (e) {
    console.warn('[bildirim olayı]', type, e);
    return { ok: false, error: 'Sunucuya ulaşılamadı.' };
  }
}

/** Yönetim: UEDAŞ / BUSKİ'yi şimdi tara; yeni kesintiler onay listesine düşer ve yöneticilere bildirilir. */
export async function scanKesintiNow(): Promise<{ ok: boolean; yeni?: number; error?: string }> {
  const user = auth.currentUser;
  if (!user) return { ok: false, error: 'Giriş gerekli' };
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(`${API_BASE}/api/push/kesinti-tara`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
      body: '{}',
    });
    const j: any = await res.json().catch(() => ({}));
    if (!res.ok || !j.success) return { ok: false, error: j.error || `HTTP ${res.status}` };
    return { ok: true, yeni: (j.uedas?.yeni || 0) + (j.buski?.yeni || 0) };
  } catch {
    return { ok: false, error: 'Sunucuya ulaşılamadı.' };
  }
}

/** Yönetim arayüzlerinden tek tuşla "tüm cihazlara" duyuru. Sonuç ekranda kısa mesajla gösterilir. */
/** Gönderim sonucunu kısa metne çevirir (kaç cihaza / kullanıcıya gittiği dahil). */
export function broadcastSummary(r: BroadcastResult): string {
  if (!r.ok) return `Cihaz bildirimi gönderilemedi: ${r.error}`;
  if (r.duplicate) return 'Bu bildirim zaten gönderilmiş; tekrar gönderilmedi.';
  if (r.hedefCihaz) return `Bildirim ${r.hedefCihaz} cihaza (${r.hedefKullanici || 0} kullanıcı) gönderildi. Ayrıntı: Yönetim → Bildirim Raporu.`;
  return 'Bildirim gönderildi. Ayrıntı: Yönetim → Bildirim Raporu.';
}

export async function broadcastPush(
  title: string,
  body: string,
  actionTab = 'profil',
  relatedId?: string,
  subTab?: string,
  opts?: BroadcastOptions
) {
  const r = await sendBroadcastPush(title, body, actionTab, relatedId, subTab, opts);
  try {
    window.dispatchEvent(new CustomEvent(r.ok ? 'mp-info' : 'mp-sync-error', { detail: broadcastSummary(r) }));
  } catch {}
  return r;
}
