import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { doc as fsDoc, updateDoc, setDoc, deleteDoc, arrayUnion, increment, where, or, orderBy, limit } from 'firebase/firestore';
import { db } from './firebase';
import { useSyncedList } from './services/useSyncedList';
import {
  parseCurrentPath,
  findMatchingRestaurant,
  findMatchingNews,
  findMatchingAd,
  generateCanonicalPath,
  syncUrlToBrowser,
  slugify,
} from './utils/urlRouter';
import { subscribeAuth, loadProfile, saveProfile, logout as firebaseLogout, finishGoogleRedirect } from './services/authService';
import { Header } from './components/Header';
import { HaberVitrini } from './components/HaberVitrini';
import { HomepageSearchBar } from './components/HomepageSearchBar';
import { CanliTvBar } from './components/CanliTvBar';
import { PopularServices } from './components/PopularServices';
import { PromoCarBanner } from './components/PromoCarBanner';
import { CampusCard } from './components/CampusCard';
import { CityServices } from './components/CityServices';
import { OfficialSection } from './components/OfficialSection';
import { WeatherWidget } from './components/WeatherWidget';
import { NewsSection } from './components/NewsSection';
import { FeaturedClassifieds } from './components/FeaturedClassifieds';
import { JobsSection } from './components/JobsSection';
import { FoodSection } from './components/FoodSection';
import { BottomNav, NavTab } from './components/BottomNav';
import { analitikBaslat, analitikKimlik, analitikOlay, analitikSayfa, esnafOlay, icerikGoruntule } from './services/analitikService';
import { AlimSatimScreen } from './components/AlimSatimScreen';
import { HaberScreen } from './components/HaberScreen';
import { HizmetScreen } from './components/HizmetScreen';

// Modals synchronized with Mutlular-Haber-GUNCEL zip
import { SearchModal } from './components/modals/SearchModal';
import { LoginModal } from './components/modals/LoginModal';
import { DeleteAccountModal } from './components/modals/DeleteAccountModal';
import { PollsModal } from './components/modals/PollsModal';
import { HomePollCard } from './components/HomePollCard';
import { SecimModal } from './components/modals/SecimModal';
import { CanliYayinModal } from './components/modals/CanliYayinModal';
import { useBlockedUids } from './services/reportService';
import { useCanliYayin, yayinAnahtari } from './services/canliYayinService';
import { useSecim } from './services/secimService';
import { usePolls, useMyVotes, votePoll } from './services/pollService';
import { recordView } from './services/newsViewService';
import { PRIVACY_URL } from './config/legal';
import {
  BusinessRegisterModal,
  RegisteredBusinessPayload,
} from './components/modals/BusinessRegisterModal';
import { LiveSupportModal } from './components/modals/LiveSupportModal';
import { SideDrawer } from './components/modals/SideDrawer';
import { PharmacyModal } from './components/modals/PharmacyModal';
import { PrayerTimesModal } from './components/modals/PrayerTimesModal';
import { StoreDetailModal } from './components/modals/StoreDetailModal';
import { ClassifiedDetailModal } from './components/modals/ClassifiedDetailModal';
import { GenericInfoModal } from './components/modals/GenericInfoModal';
import { NewsTipModal } from './components/modals/NewsTipModal';
import { DavetModal } from './components/modals/DavetModal';
import { KursuModal } from './components/modals/KursuModal';
import { LostFoundModal } from './components/modals/LostFoundModal';
import { CampaignModal } from './components/modals/CampaignModal';
import { EmergencyModal } from './components/modals/EmergencyModal';
import { CreditModal } from './components/modals/CreditModal';
import { QuoteWizardModal } from './components/modals/QuoteWizardModal';
import { HomeUlasimModal } from './components/modals/HomeUlasimModal';
import { MarketListingModal } from './components/modals/MarketListingModal';
import { NewsDetailView } from './components/modals/NewsDetailView';
import { VefatModal } from './components/modals/VefatModal';
import { EBelediyeModal } from './components/modals/EBelediyeModal';
import { SaglikOcagiModal } from './components/modals/SaglikOcagiModal';
import { MuhtarlikModal } from './components/modals/MuhtarlikModal';
import { KesintilerModal, type KesintiModalTab } from './components/modals/KesintilerModal';
import { KesintiUyariModal } from './components/KesintiUyariModal';
import { QuickActionSheet } from './components/modals/QuickActionSheet';
import { AdminPanelModal } from './components/modals/AdminPanelModal';
import { EsnafPaneliModal } from './components/modals/EsnafPaneliModal';
import { UstaPaneliModal } from './components/modals/UstaPaneliModal';
import { EditorPanelModal } from './components/modals/EditorPanelModal';
import { JobsModal } from './components/modals/JobsModal';
import { QrMenuScannerModal } from './components/modals/QrMenuScannerModal';
import { MahalleSakiniPaneliModal } from './components/modals/MahalleSakiniPaneliModal';
import { TekliflerimView } from './components/profile/TekliflerimView';
import { BildirimMerkeziView } from './components/profile/BildirimMerkeziView';
import { AndroidHeadsUpNotification } from './components/AndroidHeadsUpNotification';
import {
  registerAndroidServiceWorker,
  getAndroidNotificationPermission,
  sendAndroidAppNotification,
  updateAppIconBadge,
} from './services/androidNotificationService';

// Data
import {
  POPULAR_SERVICES,
  CLASSIFIED_ADS,
  JOB_ADS,
  RESTAURANTS_DATA,
  NEWS_LIST,
  OBITUARY_LIST,
} from './data/mockData';
import { ROLE_CONFIGS } from './data/rolesData';
import {
  ClassifiedItem,
  JobItem,
  JobApplication,
  RestaurantItem,
  NewsItem,
  ObituaryItem,
  PendingMerchantItem,
  UserProfile,
  UserRole,
  UserQuoteRequest,
  MasterOffer,
  HeroBannerItem,
  KesintiOnayItem,
  UserNotification,
  NotificationType,
  StoreShowcaseProduct,
  BusinessTypeMode,
  MuhtarlikApplication,
  NewsTipItem,
} from './types';
import {
  Smartphone,
  PhoneCall,
  Sparkles,
  Award,
  HelpCircle,
  PlusCircle,
  CheckCircle,
  Briefcase,
  Store,
  User,
  Bell,
  Shield,
  Layers,
  Wrench,
  PenTool,
  Home,
  CheckCircle2,
  LogOut,
  LogIn,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import { PLACEHOLDER_IMG } from './utils/placeholder';
import { hizmetAlaniId, HizmetAlani } from './data/hizmetAlanlari';
import { syncUstaFields } from './services/hizmetAlanlari';
import { isNative, exitNativeApp } from './native';
import { refreshPushIfGranted, askNotificationPermission, sendBroadcastPush, broadcastSummary, initNativePushClickListener, getNotificationState, type BroadcastOptions } from './services/pushService';
import { markSeen, isTrackedNotification } from './services/bildirimIstatistikService';
import { getLocationPermissionState, requestLocation, getCachedLocation } from './services/locationService';
import { izinDurumunuKaydet } from './services/izinKayit';
import { otomatikIzinPenceresiUygun } from './utils/ortam';
import { BildirimSeridi } from './components/BildirimSeridi';

import { uploadFile } from './services/uploadService';
import { notifyEvent, unregisterPush, resyncPushTopics, scanKesintiNow } from './services/pushService';

export default function App() {
  // Navigation State (URL Senkronizasyonu & Deep-linking)
  const [currentTab, setCurrentTab] = useState<NavTab>(() => {
    if (typeof window !== 'undefined') {
      const parsed = parseCurrentPath(window.location.pathname);
      return parsed.tab;
    }
    return 'anasayfa';
  });

  // Adresle doğrudan açılan ekran (/canliyayin, /muhtarlik, /kesintiler, /isilanlari)
  const [initialModal] = useState(() =>
    typeof window !== 'undefined' ? parseCurrentPath(window.location.pathname).modal : undefined
  );

  // Register Android Service Worker on mount
  useEffect(() => {
    registerAndroidServiceWorker();
  }, []);

  // User Profile & Role State (Mahalle Sakini, Esnaf, Usta, Editör, Yönetici)
  // Oturum ve rol artık Firebase Authentication + Firestore (users/{uid}, admins/{uid}) üzerinden gelir.
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const authUidRef = useRef<string | null>(null);

  useEffect(() => {
    finishGoogleRedirect().catch(() => {});
    const unsub = subscribeAuth(async (user) => {
      if (!user) {
        authUidRef.current = null;
        setUserProfile(null);
        setIsLoggedIn(false);
        setAuthReady(true);
        return;
      }
      authUidRef.current = user.uid;
      try {
        const profile = await loadProfile(user);
        if (profile) {
          setUserProfile(profile);
          setIsLoggedIn(true);
        }
      } catch {}
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const currentRole: UserRole = userProfile ? userProfile.role : 'mahalle-sakini';
  const userName = userProfile?.name || 'Misafir Kullanıcı';
  const myUid = userProfile?.uid || null;
  // Kullanıcının engellediği kişilerin içerikleri listelerden çıkarılır
  const blockedUids = useBlockedUids();
  const isStaffRole = currentRole === 'editor' || currentRole === 'yonetici' || currentRole === 'muhtar';
  // Firestore kuralları role göre daraltıldı: her koleksiyonu yalnızca yetkili rol filtresiz okuyabilir.
  //  - içerik (ilan, vefat, işletme, talep, ihbar, esnaf başvurusu, kesinti): editör + yönetici
  //  - kullanıcı kişisel verisi / iş başvuruları: yalnızca yönetici
  //  - muhtarlık başvuruları: muhtar + yönetici
  const isContentStaff = currentRole === 'editor' || currentRole === 'yonetici';
  const isAdminRole = currentRole === 'yonetici';
  const isMuhtarlikStaff = currentRole === 'muhtar' || currentRole === 'yonetici';

  // Herkese açık koleksiyonlarda onaysız kayıtlar yalnızca sahibine ve yönetime okunur.
  // (Firestore kuralları da aynısını zorunlu kılar.)
  const approvedOrMine = (field: string): any[] =>
    isContentStaff
      ? []
      : myUid
      ? [or(where(field, '==', 'approved'), where('ownerUid', '==', myUid))]
      : [where(field, '==', 'approved')];
  const visKey = `${myUid || 'anon'}-${isContentStaff}`;

  const handleSuccessLogin = (profile: UserProfile) => {
    analitikOlay('funnel_giris_gonder');
    setUserProfile(profile);
    setIsLoggedIn(true);
    setIsLoginOpen(false);
    setCurrentTab('profil');
  };

  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);
  const handleAccountDeleted = () => {
    setIsDeleteAccountOpen(false);
    setIsLoggedIn(false);
    setUserProfile(null);
    setCurrentTab('anasayfa');
  };

  const handleLogout = () => {
    // Önce bu cihazı kişiye özel konulardan çıkar, sonra oturumu kapat
    unregisterPush().finally(() => firebaseLogout().catch(() => {}));
    setIsLoggedIn(false);
    setUserProfile(null);
  };

  // Classified Ads list with live add support
  const [allClassifieds, setClassifiedList, adsReady] = useSyncedList<ClassifiedItem>('plus_ilanlar', {
    stampOwner: true,
    key: visKey,
    constraints: approvedOrMine('status'),
  });
  // Herkese görünen liste yalnızca onaylı ilanlardır
  const classifiedList = useMemo(
    () => allClassifieds.filter((a) => (!a.status || a.status === 'approved') && !(a.ownerUid && blockedUids.has(a.ownerUid))),
    [allClassifieds, blockedUids]
  );
  const pendingClassifieds = useMemo(
    () => allClassifieds.filter((a) => a.status === 'pending'),
    [allClassifieds]
  );
  // Kullanıcının kendi paneli: onaylılar + kendi ilanları (onay bekleyen / reddedilen dahil)
  const panelClassifieds = useMemo(
    () => allClassifieds.filter((a) => !a.status || a.status === 'approved' || a.ownerUid === myUid),
    [allClassifieds, myUid]
  );

  // News list with live add & remove support (Haber vitrini & akışı)
  const [newsList, setNewsList, newsReady] = useSyncedList<NewsItem>('plus_haberler', { stampOwner: true });

  // Admin Panel Modal Open State
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  // Modals Open/Close States (Matched with Zip)
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isBusinessRegisterOpen, setIsBusinessRegisterOpenRaw] = useState(false);
  const [isLiveSupportOpen, setIsLiveSupportOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isPharmacyOpen, setIsPharmacyOpen] = useState(false);
  const [isPrayersOpen, setIsPrayersOpen] = useState(false);
  const [isNewsTipOpen, setIsNewsTipOpenRaw] = useState(false);
  const [isDavetOpen, setIsDavetOpen] = useState(false);
  const [isKursuOpen, setIsKursuOpen] = useState(false);
  const [isLostFoundOpen, setIsLostFoundOpen] = useState(false);
  const [isCampaignOpen, setIsCampaignOpen] = useState(false);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState(false);
  const [isCreditOpen, setIsCreditOpen] = useState(false);
  const [isQuoteWizardOpen, setIsQuoteWizardOpenRaw] = useState(false);
  const [quotePrefill, setQuotePrefill] = useState<{ category?: string; subCategory?: string } | null>(null);
  const canSeeAllQuotes = isContentStaff || currentRole === 'usta';

  // Hizmet talepleri: sakin sadece kendi taleplerini, usta/yönetim tüm açık talepleri görür
  const [quotesAll, setUserQuotes, quotesReady] = useSyncedList<UserQuoteRequest>('plus_talepler', {
    enabled: !!myUid,
    stampOwner: true,
    key: `${myUid}-${canSeeAllQuotes}`,
    constraints: canSeeAllQuotes || !myUid ? [] : [where('ownerUid', '==', myUid)],
  });
  const userQuotes = useMemo(
    () => quotesAll.filter((q) => q.ownerUid === myUid),
    [quotesAll, myUid]
  );

  // Kişisel bildirimler (plus_users/{uid}/bildirimler) + yönetim duyuruları (plus_duyurular)
  // Liste sınırsız büyümesin: en yeni N bildirim okunur; "Daha eski" ile N artar
  const [bildirimLimit, setBildirimLimit] = useState(50);
  const [personalNotifs, setUserNotifications] = useSyncedList<UserNotification>(
    `plus_users/${myUid || '_'}/bildirimler`,
    {
      enabled: !!myUid,
      key: `${myUid}-${bildirimLimit}`,
      constraints: [orderBy('createdAtMs', 'desc'), limit(bildirimLimit)],
    }
  );
  const [announcements, setAnnouncements] = useSyncedList<UserNotification>('plus_duyurular', {
    enabled: !!myUid,
    key: `${myUid}-${bildirimLimit}`,
    constraints: [orderBy('createdAtMs', 'desc'), limit(bildirimLimit)],
  });
  // Tarih damgası olmayan yeni bildirim sorguda kaybolmasın: eklerken damgala
  const addPersonalNotif = (n: UserNotification) =>
    setUserNotifications((prev) => [{ ...n, createdAtMs: n.createdAtMs || Date.now() }, ...prev]);
  const [readAnn, setReadAnn] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('mutlular_read_announcements') || '[]');
    } catch {
      return [];
    }
  });
  const [hiddenAnn, setHiddenAnn] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('mutlular_hidden_announcements') || '[]');
    } catch {
      return [];
    }
  });
  useEffect(() => {
    try {
      // Sonsuz büyümesin: en çok 200 kimlik tutulur
      localStorage.setItem('mutlular_read_announcements', JSON.stringify(readAnn.slice(-200)));
      localStorage.setItem('mutlular_hidden_announcements', JSON.stringify(hiddenAnn.slice(-200)));
    } catch {}
  }, [readAnn, hiddenAnn]);
  const userNotifications = useMemo<UserNotification[]>(
    () =>
      [
        ...personalNotifs,
        ...announcements
          .filter((a) => !hiddenAnn.includes(a.id))
          // 14 günden eski duyurular listede gösterilmez
          .filter((a) => !a.createdAtMs || Date.now() - a.createdAtMs < 14 * 86400000)
          // Rolü uymayan (ör. yalnız yönetime giden) duyurular başkalarında görünmez
          .filter((a) => {
            const h = a.hedef;
            if (!h || h === 'herkes') return true;
            if (currentRole === 'yonetici') return true;
            if (h === 'yonetim') return currentRole === 'editor';
            if (h === 'muhtar') return currentRole === 'muhtar';
            if (h === 'esnaf') return currentRole === 'esnaf';
            return false;
          })
          .map((a) => ({ ...a, read: readAnn.includes(a.id) })),
      ].sort((a: any, b: any) => (b.createdAtMs || 0) - (a.createdAtMs || 0)),
    [personalNotifs, announcements, readAnn, hiddenAnn, currentRole]
  );

  // 30 günden eski kişisel bildirimler oturum başına bir kez sessizce silinir
  const eskiTemizlendi = useRef(false);
  useEffect(() => {
    if (eskiTemizlendi.current || !myUid || !personalNotifs.length) return;
    eskiTemizlendi.current = true;
    const sinir = Date.now() - 30 * 86400000;
    const eskiler = personalNotifs.filter((n) => n.createdAtMs && n.createdAtMs < sinir);
    if (eskiler.length) setUserNotifications((prev) => prev.filter((n) => !(n.createdAtMs && n.createdAtMs < sinir)));
  }, [myUid, personalNotifs]);

  // Senkron/yetki hataları için bildirim şeridi
  const [loadErrors, setLoadErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    const onErr = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      setLoadErrors((prev) => ({ ...prev, [d.path]: d.code || 'hata' }));
    };
    const onOk = (e: Event) => {
      const d = (e as CustomEvent).detail || {};
      setLoadErrors((prev) => {
        if (!(d.path in prev)) return prev;
        const next = { ...prev };
        delete next[d.path];
        return next;
      });
    };
    window.addEventListener('mp-load-error', onErr);
    window.addEventListener('mp-load-ok', onOk);
    window.addEventListener('mp-load-clear', onOk);
    return () => {
      window.removeEventListener('mp-load-error', onErr);
      window.removeEventListener('mp-load-ok', onOk);
      window.removeEventListener('mp-load-clear', onOk);
    };
  }, []);
  const [syncError, setSyncError] = useState<string | null>(null);
  useEffect(() => {
    const h = (e: Event) => {
      setSyncError((e as CustomEvent).detail || 'Bir hata oluştu.');
      setTimeout(() => setSyncError(null), 4500);
    };
    window.addEventListener('mp-sync-error', h);
    return () => window.removeEventListener('mp-sync-error', h);
  }, []);
  const [profileSubTab, setProfileSubTab] = useState<'profil' | 'tekliflerim' | 'bildirimler'>('profil');
  const [isBusOpen, setIsBusOpen] = useState(false);
  const [isMarketListingOpen, setIsMarketListingOpenRaw] = useState(false);
  const [isVefatOpen, setIsVefatOpen] = useState(false);
  const [isEBelediyeOpen, setIsEBelediyeOpen] = useState(false);
  const [isSaglikOcagiOpen, setIsSaglikOcagiOpen] = useState(false);
  const [isMuhtarlikOpen, setIsMuhtarlikOpen] = useState(initialModal === 'muhtarlik');
  const [muhtarlikInitialTab, setMuhtarlikInitialTab] = useState<'iletisim' | 'talep' | 'basvurular' | 'evrak' | 'rehber'>('iletisim');
  const [muhtarlikApplications, setMuhtarlikApplications] = useSyncedList<MuhtarlikApplication>('plus_muhtarlik', {
    enabled: !!myUid,
    stampOwner: true,
    key: `${myUid}-${isMuhtarlikStaff}`,
    constraints: isMuhtarlikStaff || !myUid ? [] : [where('ownerUid', '==', myUid)],
  });
  const [isKesintilerOpen, setIsKesintilerOpen] = useState(initialModal === 'kesintiler');
  const [vefatModalInitialTab, setVefatModalInitialTab] = useState<'vitrin' | 'ilan-ver' | 'onay-bekleyenler'>('vitrin');
  const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
  const [isEsnafPaneliOpen, setIsEsnafPaneliOpen] = useState(false);
  const [isUstaPaneliOpen, setIsUstaPaneliOpen] = useState(false);
  const [isEditorPanelOpen, setIsEditorPanelOpen] = useState(false);
  const [isMahalleSakiniPaneliOpen, setIsMahalleSakiniPaneliOpen] = useState(false);
  const [residentInitialTab, setResidentInitialTab] = useState<'ozet' | 'muhtarlik' | undefined>(undefined);
  const [isJobsModalOpen, setIsJobsModalOpen] = useState(initialModal === 'isler');

  // --- Giriş zorunluluğu: giriş yapmadan yalnızca gezilebilir, hiçbir şey paylaşılamaz ---
  const [loginNotice, setLoginNotice] = useState<string | null>(null);
  const [loginInitialRole, setLoginInitialRole] = useState<UserRole | undefined>(undefined);
  const promptLogin = (message = 'Paylaşım yapmak için giriş yapmalısınız.', role?: UserRole) => {
    setLoginNotice(message);
    setLoginInitialRole(role);
    setIsLoginOpen(true);
  };
  /** Giriş yoksa giriş penceresini açar ve true döner (işlem durdurulmalı). */
  const requireLogin = (message?: string): boolean => {
    if (isLoggedIn) return false;
    promptLogin(message);
    return true;
  };

  // --- Hizmet alanları ustalar tarafından açılır ---
  const [hizmetAlanlari] = useSyncedList<HizmetAlani>('plus_hizmet_alanlari');
  const activeFields = useMemo(
    () => hizmetAlanlari.filter((f) => (f.ustalar || []).length > 0).map((f) => ({ id: f.id, name: f.name })),
    [hizmetAlanlari]
  );
  const activeFieldNames = useMemo(() => activeFields.map((f) => f.name), [activeFields]);

  // Kesinti onayı: tarama yeni kesinti bulunca kayıt açar ve yöneticilere bildirir; yönetici onaylarsa herkese gider
  const [kesintiOnay] = useSyncedList<KesintiOnayItem>('plus_kesinti_onay', {
    enabled: isContentStaff && !!myUid,
    key: visKey,
  });
  const handleApproveKesinti = async (id: string) => {
    const r = await notifyEvent('kesinti-onay', { id });
    window.dispatchEvent(
      r.ok
        ? new CustomEvent('mp-info', { detail: r.skipped ? 'Bu kesinti daha önce işlenmiş.' : 'Kesinti onaylandı; tüm kullanıcılara bildirildi.' })
        : new CustomEvent('mp-sync-error', { detail: `Onaylanamadı: ${r.error}` })
    );
  };
  const handleRejectKesinti = (id: string) => {
    updateDoc(fsDoc(db, 'plus_kesinti_onay', id), { status: 'reddedildi' }).catch(() =>
      window.dispatchEvent(new CustomEvent('mp-sync-error', { detail: 'Reddedilemedi. Yetkinizi kontrol edin.' }))
    );
  };
  const handleScanKesinti = async () => {
    const r = await scanKesintiNow();
    window.dispatchEvent(
      r.ok
        ? new CustomEvent('mp-info', { detail: r.yeni ? `${r.yeni} yeni kesinti bulundu; onay listesine eklendi.` : 'Yeni kesinti bulunmadı.' })
        : new CustomEvent('mp-sync-error', { detail: `Tarama yapılamadı: ${r.error}` })
    );
  };

  const setIsMarketListingOpen = (v: boolean) => {
    if (v && requireLogin('İlan vermek için giriş yapmalısınız.')) return;
    setIsMarketListingOpenRaw(v);
  };
  const setIsNewsTipOpen = (v: boolean) => {
    if (v && requireLogin('Haber göndermek için giriş yapmalısınız.')) return;
    setIsNewsTipOpenRaw(v);
  };
  const setIsQuoteWizardOpen = (v: boolean) => {
    if (v) {
      if (requireLogin('Hizmet talebi oluşturmak için giriş yapmalısınız.')) return;
      if (activeFieldNames.length === 0) {
        window.alert('Henüz hizmet alanı açılmadı. Ustalar kayıt olup alan seçtikçe buradan talep oluşturabilirsiniz.');
        return;
      }
    }
    setIsQuoteWizardOpenRaw(v);
  };
  // Esnaf paneli yalnızca "Esnaf" olarak kayıt olmuş hesaplarla oluşturulabilir
  const setIsBusinessRegisterOpen = (v: boolean) => {
    if (v) {
      if (!isLoggedIn) {
        promptLogin('Esnaf paneli oluşturmak için esnaf olarak kayıt olup giriş yapmalısınız.', 'esnaf');
        return;
      }
      if (currentRole !== 'esnaf') {
        window.alert('Esnaf paneli oluşturmak için "Esnaf" olarak kayıt olmalısınız. Çıkış yapıp üyelik türü olarak Esnaf seçerek yeni hesap açın.');
        return;
      }
    }
    setIsBusinessRegisterOpenRaw(v);
  };
  const [jobList, setJobList] = useSyncedList<JobItem>('plus_isler', { stampOwner: true });
  // İş başvuruları (ad, telefon...) herkese açık ilan belgesinde DEĞİL, özel koleksiyonda tutulur.
  // Başvuran kendi başvurusunu, ilan sahibi kendi ilanına gelenleri, yönetim hepsini görür.
  const [jobApplications, setJobApplications] = useSyncedList<JobApplication>('plus_is_basvurulari', {
    enabled: !!myUid,
    key: visKey,
    constraints: isAdminRole || !myUid ? [] : [or(where('applicantUid', '==', myUid), where('jobOwnerUid', '==', myUid))],
  });
  const jobsForUi = useMemo(
    () =>
      jobList
        .filter((j) => !(j.ownerUid && blockedUids.has(j.ownerUid)))
        .map((j) => ({ ...j, applications: jobApplications.filter((a) => a.jobId === j.id) })),
    [jobList, jobApplications, blockedUids]
  );

  const [obituaryList, setObituaryList, obituaryReady] = useSyncedList<ObituaryItem>('plus_vefat', {
    stampOwner: true,
    key: visKey,
    constraints: approvedOrMine('status'),
  });
  // Tüm işletmeler (herkes okur). Onaysız/reddedilenler yalnızca sahibine ve yönetime görünür.
  const [allRestaurants, setRestaurantsList, restaurantsReady] = useSyncedList<RestaurantItem>('plus_isletmeler', {
    stampOwner: true,
    key: visKey,
    constraints: approvedOrMine('approvalStatus'),
  });
  const restaurantsList = useMemo(
    () =>
      allRestaurants
        .filter(
          (r) =>
            !r.approvalStatus ||
            r.approvalStatus === 'approved' ||
            (!!myUid && r.ownerUid === myUid) ||
            isContentStaff
        )
        .map((r) => ({
          ...r,
          image: r.image || PLACEHOLDER_IMG,
        })),
    [allRestaurants, myUid, isContentStaff]
  );
  const ownStore = useMemo(
    () => (myUid ? allRestaurants.find((r) => r.ownerUid === myUid) || null : null),
    [allRestaurants, myUid]
  );

  // Esnaf başvuruları: yönetim hepsini, esnaf yalnızca kendi başvurusunu görür
  const [merchantsList, setMerchantsList, merchantsReady] = useSyncedList<PendingMerchantItem>('plus_esnaf_basvurulari', {
    enabled: !!myUid,
    stampOwner: true,
    key: `${myUid}-${isContentStaff}`,
    constraints: isContentStaff || !myUid ? [] : [where('ownerUid', '==', myUid)],
  });

  // Vatandaş haber ihbarları: gönderen kendi ihbarını, yönetim hepsini görür
  const [newsTipList, setNewsTipList, newsTipReady] = useSyncedList<NewsTipItem>('plus_haber_ihbar', {
    enabled: !!myUid,
    stampOwner: true,
    key: `${myUid}-${isContentStaff}`,
    constraints: isContentStaff || !myUid ? [] : [where('ownerUid', '==', myUid)],
  });

  // Yönetim/editör: giriş yapınca (ve yeni içerik gelince) onay bekleyenlerin özeti
  // Bildirim Merkezi'ne yazılır, ekranda kısa uyarı gösterilir.
  const pendingSummary = useMemo(
    () => ({
      ilan: pendingClassifieds.length,
      vefat: obituaryList.filter((o) => o.status === 'pending').length,
      esnaf: merchantsList.filter((m) => m.status === 'pending').length,
      ihbar: newsTipList.filter((t) => t.status === 'pending').length,
      kesinti: kesintiOnay.filter((k) => k.status === 'bekliyor').length,
    }),
    [pendingClassifieds, obituaryList, merchantsList, newsTipList, kesintiOnay]
  );
  const pendingSigRef = useRef('');
  const pendingTotalRef = useRef(0);
  useEffect(() => {
    if (!isContentStaff || !myUid) {
      pendingSigRef.current = '';
      pendingTotalRef.current = 0;
      return;
    }
    // Listeler ilk kez yüklenmeden sayma (yarım sayıyla bildirim vermemek için)
    if (!(adsReady && merchantsReady && obituaryReady && newsTipReady)) return;
    const parts: string[] = [];
    if (pendingSummary.vefat) parts.push(`${pendingSummary.vefat} cenaze/vefat ilanı`);
    if (pendingSummary.ilan) parts.push(`${pendingSummary.ilan} mahalle ilanı`);
    if (pendingSummary.esnaf) parts.push(`${pendingSummary.esnaf} esnaf başvurusu`);
    if (pendingSummary.ihbar) parts.push(`${pendingSummary.ihbar} haber ihbarı`);
    if (pendingSummary.kesinti) parts.push(`${pendingSummary.kesinti} kesinti bildirimi`);
    const total =
      pendingSummary.vefat + pendingSummary.ilan + pendingSummary.esnaf + pendingSummary.ihbar + pendingSummary.kesinti;
    const sig = `${myUid}:${parts.join('|')}`;
    if (sig === pendingSigRef.current) return;
    const first = pendingSigRef.current === '';
    const grew = total > pendingTotalRef.current;
    pendingSigRef.current = sig;
    pendingTotalRef.current = total;
    const bildirimRef = fsDoc(db, 'plus_users', myUid, 'bildirimler', 'bekleyen-onay');
    if (total === 0) {
      deleteDoc(bildirimRef).catch(() => {});
      return;
    }
    const mesaj = `${parts.join(', ')} onayınızı bekliyor.`;
    const now = Date.now();
    const d = new Date(now);
    const p2 = (n: number) => String(n).padStart(2, '0');
    setDoc(bildirimRef, {
      id: 'bekleyen-onay',
      type: 'sistem',
      title: 'Onay bekleyen içerikler var',
      message: mesaj,
      date: `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`,
      read: false,
      actionTab: 'onay_bekleyen',
      createdAtMs: now,
      sender: 'Mutlular Plus',
    }).catch(() => {});
    // Giriş anında ve yeni içerik geldiğinde uyar; onaylayıp sayı azalınca sessiz kal
    if (first || grew) {
      window.dispatchEvent(new CustomEvent('mp-info', { detail: `Onay bekleyen: ${parts.join(', ')}.` }));
    }
  }, [isContentStaff, myUid, pendingSummary, adsReady, merchantsReady, obituaryReady, newsTipReady]);

  // Mahalle anketleri: herkes okur, giriş yapan oy verir (oy sunucuda atomik sayılır)
  const polls = usePolls();
  const myVotes = useMyVotes(myUid || undefined);
  const [isPollsOpen, setIsPollsOpen] = useState(false);
  // Muhtarlık seçimi sonuçları (yönetim elle girer, herkes canlı görür)
  const secim = useSecim();
  const [isSecimOpen, setIsSecimOpen] = useState(false);
  // YouTube canlı yayın: vitrinde gösterilir, dokununca tam ekran açılır
  const { ayar: canliAyar, durum: canli, otomatik: canliOtomatik, yenile: canliYenile, hazir: canliHazir } = useCanliYayin();
  const [isCanliOpen, setIsCanliOpen] = useState(initialModal === 'canli');
  // /canliyayin adresiyle açıldıysa yayın olmasa da ekran açık kalır ("yayın yok" yazar); kullanıcı kapatınca normale döner
  const canliDeepRef = useRef(initialModal === 'canli');
  // Yayın varsa canlı yayın ekranını aç; yoksa kısa bilgi ver
  const openCanliYayin = () => {
    if (canli.live) setIsCanliOpen(true);
    else window.dispatchEvent(new CustomEvent('mp-info', { detail: 'Şu an canlı yayın yok. Yayın başlayınca burada görünür.' }));
  };
  // Site açılınca yayın varsa ekran kendiliğinden açılır (her yayın için oturumda bir kez); yayın bitince kapanır
  const canliAnahtar = yayinAnahtari(canli);
  useEffect(() => {
    if (!canliAnahtar) {
      if (!canliDeepRef.current) setIsCanliOpen(false);
      return;
    }
    let gorulen = '';
    try {
      gorulen = sessionStorage.getItem('mp-canli-acildi') || '';
    } catch {}
    if (gorulen === canliAnahtar) return;
    try {
      sessionStorage.setItem('mp-canli-acildi', canliAnahtar);
    } catch {}
    setIsCanliOpen(true);
  }, [canliAnahtar]);
  const [focusPollId, setFocusPollId] = useState<string | undefined>(undefined);
  const handleVotePoll = async (pollId: string, optionIds: string[]): Promise<boolean> => {
    if (requireLogin('Oy vermek için giriş yapmalısınız.')) return false;
    await votePoll(pollId, optionIds);
    return true;
  };

  const nowStamp = () => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };

  const handleSubmitNewsTip = async (data: {
    title: string;
    location: string;
    description: string;
    phone: string;
    imageFiles: File[];
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!myUid) return { ok: false, error: 'Haber göndermek için giriş yapmalısınız.' };
    try {
      const images = (await Promise.all(data.imageFiles.slice(0, 6).map((f) => uploadFile(f)))).filter(Boolean);
      const item: NewsTipItem = {
        id: `tip-${Date.now()}`,
        ownerUid: myUid,
        authorName: userProfile?.name || 'Vatandaş',
        title: data.title,
        location: data.location,
        description: data.description,
        phone: data.phone,
        images,
        status: 'pending',
        date: nowStamp(),
      };
      const ok = await setNewsTipList((prev) => [item, ...prev]);
      if (!ok) return { ok: false, error: 'İhbar kaydedilemedi. Bağlantınızı kontrol edip tekrar deneyin.' };
      notifyEvent('haber-ihbar', { id: item.id });
      analitikOlay('funnel_ihbar_gonder');
      return { ok: true };
    } catch (e: any) {
      return { ok: false, error: e?.message || 'Fotoğraflar yüklenemedi.' };
    }
  };

  const handleApproveNewsTip = async (tip: NewsTipItem, edited?: NewsItem) => {
    const newsId = `news-${tip.id}`;
    const desc = tip.description || '';
    const news: NewsItem = edited ? { ...edited, id: newsId } : {
      id: newsId,
      title: tip.title,
      summary: desc.length > 200 ? `${desc.slice(0, 197)}…` : desc,
      content: desc + (tip.location ? `\n\nKonum: ${tip.location}` : ''),
      category: 'Şehir & Yaşam',
      date: nowStamp(),
      image: tip.images?.[0] || '',
      readCount: '1 Okunma',
    };
    const ok = await setNewsList((prev) => [news, ...prev.filter((n) => n.id !== newsId)]);
    if (!ok) return;
    await setNewsTipList((prev) => prev.map((t) => (t.id === tip.id ? { ...t, status: 'approved', newsId } : t)));
    notifyEvent('haber-ihbar-sonuc', { id: tip.id });
  };

  const handleRejectNewsTip = async (tip: NewsTipItem) => {
    await setNewsTipList((prev) => prev.map((t) => (t.id === tip.id ? { ...t, status: 'rejected' } : t)));
    notifyEvent('haber-ihbar-sonuc', { id: tip.id });
  };

  // Ana sayfa vitrin afişleri (yönetici yükler)
  const [heroBanners, setHeroBanners] = useSyncedList<HeroBannerItem>('plus_vitrin', { stampOwner: true });

  // Selected Item Detail Modals (URL ile çift yönlü senkronize)
  const [selectedRestaurant, setSelectedRestaurant] = useState<RestaurantItem | null>(() => {
    if (typeof window !== 'undefined') {
      const parsed = parseCurrentPath(window.location.pathname);
      if (parsed.esnafSlug) {
        return findMatchingRestaurant(parsed.esnafSlug, restaurantsList) || null;
      }
    }
    return null;
  });
  const [selectedTableForModal, setSelectedTableForModal] = useState<number | 'paket'>(1);
  const [selectedModeForStoreModal, setSelectedModeForStoreModal] = useState<'qr_menu' | 'magaza_vitrini'>(() => {
    if (typeof window !== 'undefined') {
      const parsed = parseCurrentPath(window.location.pathname);
      if (parsed.esnafSlug) {
        const match = findMatchingRestaurant(parsed.esnafSlug, restaurantsList);
        if (match?.businessMode) return match.businessMode;
      }
    }
    return 'qr_menu';
  });
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [esnafSectionDefaultMode, setEsnafSectionDefaultMode] = useState<'all' | 'qr_menu' | 'magaza_vitrini'>('all');
  const [selectedAd, setSelectedAd] = useState<ClassifiedItem | null>(() => {
    if (typeof window !== 'undefined') {
      const parsed = parseCurrentPath(window.location.pathname);
      if (parsed.adId) {
        return findMatchingAd(parsed.adId, classifiedList) || null;
      }
    }
    return null;
  });
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(() => {
    if (typeof window !== 'undefined') {
      const parsed = parseCurrentPath(window.location.pathname);
      if (parsed.newsId) {
        return findMatchingNews(parsed.newsId, newsList) || null;
      }
    }
    return null;
  });

  // Haber açıldığında okunma sayılır (uygulama içi tıklama, bildirim ve Instagram/WhatsApp bağlantısı dahil)
  useEffect(() => {
    if (selectedNews?.id) {
      recordView(selectedNews.id);
      icerikGoruntule('haber', selectedNews.id, selectedNews.title, selectedNews.category);
    }
  }, [selectedNews?.id]);

  // Anonim kullanım analitiği (yönetim paneli /yonetimpaneli için): oturum, sekme, içerik ilgisi
  useEffect(() => {
    analitikBaslat();
  }, []);
  useEffect(() => {
    analitikKimlik(
      userProfile?.uid ? { uid: userProfile.uid, rol: userProfile.role, giris: userProfile.loginMethod || 'form' } : null
    );
  }, [userProfile?.uid, userProfile?.role]);
  useEffect(() => {
    analitikOlay('sekme_' + currentTab);
  }, [currentTab]);
  useEffect(() => {
    if (selectedAd?.id) icerikGoruntule('ilan', String(selectedAd.id), (selectedAd as any).title || '', (selectedAd as any).category);
  }, [selectedAd?.id]);
  useEffect(() => {
    if (selectedRestaurant?.id) esnafOlay(String(selectedRestaurant.id), 'goruntule');
  }, [selectedRestaurant?.id]);
  useEffect(() => {
    if (selectedRestaurant?.id)
      icerikGoruntule('esnaf', String(selectedRestaurant.id), (selectedRestaurant as any).name || '', (selectedRestaurant as any).category);
  }, [selectedRestaurant?.id]);
  const acikModulAdi = isCanliOpen
    ? 'canli'
    : isVefatOpen
    ? 'vefat'
    : isKesintilerOpen
    ? 'kesintiler'
    : isMuhtarlikOpen
    ? 'muhtarlik'
    : isJobsModalOpen
    ? 'isler'
    : isPharmacyOpen
    ? 'eczane'
    : isBusOpen
    ? 'ulasim'
    : '';
  useEffect(() => {
    if (acikModulAdi) analitikOlay('modul_' + acikModulAdi);
  }, [acikModulAdi]);
  // Huniler (funnel): ekranın açılması ve işlemin tamamlanması ayrı sayılır; panelde "açan → tamamlayan" oranı görünür
  useEffect(() => { if (isQuoteWizardOpen) analitikOlay('funnel_hizmet_ac'); }, [isQuoteWizardOpen]);
  useEffect(() => { if (isMarketListingOpen) analitikOlay('funnel_ilan_ac'); }, [isMarketListingOpen]);
  useEffect(() => { if (isNewsTipOpen) analitikOlay('funnel_ihbar_ac'); }, [isNewsTipOpen]);
  useEffect(() => { if (isDavetOpen) analitikOlay('funnel_davet_ac'); }, [isDavetOpen]);
  useEffect(() => { if (isLoginOpen) analitikOlay('funnel_giris_ac'); }, [isLoginOpen]);
  useEffect(() => { if (isBusinessRegisterOpen) analitikOlay('funnel_esnaf_ac'); }, [isBusinessRegisterOpen]);
  useEffect(() => { if (isVefatOpen) analitikOlay('funnel_vefat_ac'); }, [isVefatOpen]);
  // Şu an hangi ekranda: açık modül varsa o, yoksa sekme (anasayfa, haber, alim-satim, yemek, hizmet, profil)
  useEffect(() => {
    analitikSayfa(acikModulAdi || currentTab);
  }, [acikModulAdi, currentTab]);

  // Generic Info Modal
  const [genericModalData, setGenericModalData] = useState<{
    isOpen: boolean;
    title: string;
    subtitle?: string;
    content: React.ReactNode;
  }>({
    isOpen: false,
    title: '',
    content: null,
  });

  // Sync Android App Icon Badge on Home Screen
  useEffect(() => {
    const unread = userNotifications.filter((n) => !n.read).length;
    updateAppIconBadge(unread);
  }, [userNotifications]);

  // ---- Bildirimden yönlendirme: Kesintiler (elektrik / su sekmesi) ve haber detayı (tam ekran)
  const [kesintiInitialTab, setKesintiInitialTab] = useState<KesintiModalTab>('tumu');
  useEffect(() => {
    // Modal kapanınca sekme sıfırlanır; menüden açılınca yine "Tümü" ile başlar
    if (!isKesintilerOpen) setKesintiInitialTab('tumu');
  }, [isKesintilerOpen]);

  const newsListRef = useRef<NewsItem[]>(newsList);
  newsListRef.current = newsList;
  const pendingNewsIdRef = useRef<string | null>(null);

  const openNewsFromNotification = (id: string) => {
    const found = newsListRef.current.find((n) => n.id === id);
    if (found) {
      pendingNewsIdRef.current = null;
      setSelectedNews(found);
      return;
    }
    // Uygulama bildirimle yeni açıldıysa haber listesi henüz gelmemiş olabilir: gelince açılır
    pendingNewsIdRef.current = id;
    setCurrentTab('haber');
    setTimeout(() => {
      if (pendingNewsIdRef.current === id) pendingNewsIdRef.current = null;
    }, 20000);
  };

  useEffect(() => {
    const id = pendingNewsIdRef.current;
    if (!id) return;
    const found = newsList.find((n) => n.id === id);
    if (found) {
      pendingNewsIdRef.current = null;
      setSelectedNews(found);
    }
  }, [newsList]);

  /** true dönerse yönlendirme burada yapılmıştır (kesinti sekmesi / haber detayı) */
  const handleSpecialNotificationNav = (tab?: string, subTab?: string, relatedId?: string, title?: string): boolean => {
    // Eski Worker sürümü kesinti bildirimini 'anasayfa' ile gönderiyordu: başlıktan tanı
    if ((!tab || tab === 'anasayfa') && title && /(Elektrik|Su) Kesintisi/i.test(title)) {
      tab = 'kesinti';
      subTab = /Elektrik/i.test(title) ? 'uedas' : 'buski';
    }
    // Eski sürüm haber bildirimi haber kimliği taşımıyordu: başlıktan haberi bul
    if ((tab === 'haber' || tab === 'haberler') && !relatedId && title) {
      const clean = title
        .replace(/^[^\p{L}\p{N}]+/u, '')
        .replace(/^SON DAKİKA:\s*/i, '')
        .trim()
        .toLocaleLowerCase('tr-TR');
      const hit = newsListRef.current.find((n) => (n.title || '').trim().toLocaleLowerCase('tr-TR') === clean);
      if (hit) relatedId = hit.id;
    }
    if (tab === 'secim') {
      setIsSecimOpen(true);
      return true;
    }
    // Canlı yayın bildirimi: yayın gerçekten sürüyorsa tam ekran izleme açılır (yoksa eski Canlı TV akışı)
    if (tab === 'canli_yayin' && canli.live) {
      setIsCanliOpen(true);
      return true;
    }
    if (tab === 'anket' || tab === 'anketler') {
      setFocusPollId(relatedId);
      setIsPollsOpen(true);
      return true;
    }
    if (tab === 'kesinti' || tab === 'kesintiler') {
      setKesintiInitialTab(
        subTab === 'buski' || subTab === 'su' ? 'buski' : subTab === 'uedas' || subTab === 'elektrik' ? 'uedas' : 'tumu'
      );
      setIsKesintilerOpen(true);
      return true;
    }
    if ((tab === 'haber' || tab === 'haberler' || tab === 'haber_detay') && relatedId) {
      openNewsFromNotification(relatedId);
      return true;
    }
    return false;
  };
  const specialNavRef = useRef(handleSpecialNotificationNav);
  specialNavRef.current = handleSpecialNotificationNav;

  // Özel olmayan bildirim hedefleri (sekmeler, paneller)
  const handleGenericNotificationNav = (tab?: string, subTab?: string) => {
    if (!tab) return;
    if (tab === 'muhtarlik_talebim') {
      // Talep sahibi: cevabı kendi "Muhtarlık" sekmesinde görür; muhtar/yönetici ise masaya gider
      if (currentRole === 'muhtar' || currentRole === 'yonetici') {
        setMuhtarlikInitialTab('basvurular');
        setIsMuhtarlikOpen(true);
      } else {
        setResidentInitialTab('muhtarlik');
        setIsMahalleSakiniPaneliOpen(true);
      }
    } else if (tab === 'muhtar_paneli' || tab === 'muhtarlik') {
      setMuhtarlikInitialTab('basvurular');
      setIsMuhtarlikOpen(true);
    } else if (tab === 'onay_bekleyen') {
      if (currentRole === 'yonetici') setIsAdminOpen(true);
      else setIsEditorPanelOpen(true);
    } else if (tab === 'canli_yayin') {
      openCanliYayin();
    } else if (tab === 'vefat') {
      setIsVefatOpen(true);
    } else if (tab === 'tekliflerim' || tab === 'bildirimler') {
      setCurrentTab('profil');
      setProfileSubTab(tab as 'tekliflerim' | 'bildirimler');
    } else if (tab === 'haber' || tab === 'haberler') {
      setCurrentTab('haber');
    } else if (tab === 'alim_satim' || tab === 'alim-satim') {
      setCurrentTab('alim-satim');
    } else if (['anasayfa', 'esnaf', 'hizmet', 'profil'].includes(tab)) {
      setCurrentTab(tab as NavTab);
      if (subTab === 'tekliflerim' || subTab === 'bildirimler') setProfileSubTab(subTab);
    }
  };
  const genericNavRef = useRef(handleGenericNotificationNav);
  genericNavRef.current = handleGenericNotificationNav;

  useEffect(() => {
    // Android uygulaması: bildirime dokunma dinleyicisi giriş beklemeden, uygulama açılır açılmaz kurulur
    initNativePushClickListener();
    const onClick = (e: Event) => {
      const p: any = (e as CustomEvent).detail || {};
      if (p.nid) markSeen(String(p.nid), 'push');
      analitikOlay('bildirim_dokundu');
      if (specialNavRef.current(p.actionTab, p.subTab, p.relatedId, p.title)) return;
      genericNavRef.current(p.actionTab, p.subTab);
    };
    window.addEventListener('mp-notification-click', onClick);
    return () => window.removeEventListener('mp-notification-click', onClick);
  }, []);

  // Handle incoming Android Push Notification clicks and deep links
  useEffect(() => {
    // 1. Check URL parameters on mount (if opened from cold notification click or shortcut)
    try {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      const subTabParam = params.get('subTab');
      const actionParam = params.get('action');
      const relatedParam = params.get('relatedId');
      const titleParam = params.get('nt');
      const nidParam = params.get('nid');
      if (nidParam) markSeen(nidParam, 'push');

      if (actionParam === 'ulasim') {
        setIsBusOpen(true);
      }
      if (tabParam && !specialNavRef.current(tabParam, subTabParam || undefined, relatedParam || undefined, titleParam || undefined)) {
        if (tabParam === 'tekliflerim') {
          setCurrentTab('profil');
          setProfileSubTab('tekliflerim');
        } else if (tabParam === 'bildirimler') {
          setCurrentTab('profil');
          setProfileSubTab('bildirimler');
        } else if (['anasayfa', 'esnaf', 'hizmet', 'haberler', 'alim-satim', 'profil'].includes(tabParam)) {
          setCurrentTab(tabParam as NavTab);
          if (subTabParam && (subTabParam === 'tekliflerim' || subTabParam === 'bildirimler' || subTabParam === 'profil')) {
            setProfileSubTab(subTabParam);
          }
        }
      }
    } catch (e) {}

    // 2. Service Worker push click postMessage event listener
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const messageHandler = (event: MessageEvent) => {
        if (event.data && event.data.type === 'NOTIFICATION_CLICKED') {
          const payload = event.data.payload || {};
          if (payload.nid) markSeen(String(payload.nid), 'push');
          const actionTab = payload.actionTab;
          const subTab = payload.subTab;

          if (specialNavRef.current(actionTab, subTab, payload.relatedId, payload.title)) return;

          if (actionTab === 'canli_yayin') {
            openCanliYayin();
          } else if (actionTab === 'vefat') {
            setIsVefatOpen(true);
          } else if (actionTab === 'tekliflerim') {
            setCurrentTab('profil');
            setProfileSubTab('tekliflerim');
          } else if (actionTab === 'bildirimler') {
            setCurrentTab('profil');
            setProfileSubTab('bildirimler');
          } else if (actionTab === 'haber' || actionTab === 'haberler') {
            setCurrentTab('haber');
          } else if (actionTab === 'alim_satim' || actionTab === 'alim-satim') {
            setCurrentTab('alim-satim');
          } else if (actionTab === 'hizmet') {
            setCurrentTab('hizmet');
          } else if (actionTab && ['anasayfa', 'esnaf', 'hizmet', 'haber', 'alim-satim', 'profil'].includes(actionTab)) {
            setCurrentTab(actionTab as NavTab);
            if (subTab && (subTab === 'tekliflerim' || subTab === 'bildirimler' || subTab === 'profil')) {
              setProfileSubTab(subTab);
            }
          }
        }
      };

      navigator.serviceWorker.addEventListener('message', messageHandler);
      return () => {
        navigator.serviceWorker.removeEventListener('message', messageHandler);
      };
    }
  }, []);

  // Paylaşılan bağlantı (haber / ilan / esnaf) ile açıldıysa: ilk adresi hatırla, veriler yüklenince ilgili sayfayı aç.
  // Veri gelene kadar adres çubuğu temizlenmez (eskiden hemen "/haber"e düşüyordu).
  const deepLinkRef = useRef<ReturnType<typeof parseCurrentPath> | null>(
    typeof window !== 'undefined'
      ? (() => {
          const p = parseCurrentPath(window.location.pathname);
          return p.newsId || p.adId || p.esnafSlug ? p : null;
        })()
      : null
  );
  const [deepLinkTick, setDeepLinkTick] = useState(0);

  useEffect(() => {
    const dl = deepLinkRef.current;
    if (!dl) return;
    let resolved = false;
    let failed = false;
    if (dl.newsId) {
      const f = findMatchingNews(dl.newsId, newsList);
      if (f) {
        setSelectedNews(f);
        resolved = true;
      } else if (newsReady) failed = true;
    } else if (dl.adId) {
      const f = findMatchingAd(dl.adId, classifiedList);
      if (f) {
        setSelectedAd(f);
        resolved = true;
      } else if (adsReady) failed = true;
    } else if (dl.esnafSlug) {
      const f = findMatchingRestaurant(dl.esnafSlug, restaurantsList);
      if (f) {
        setSelectedRestaurant(f);
        resolved = true;
      } else if (restaurantsReady) failed = true;
    }
    if (resolved || failed) {
      deepLinkRef.current = null;
      setDeepLinkTick((t) => t + 1);
      if (failed) {
        window.dispatchEvent(new CustomEvent('mp-sync-error', { detail: 'Bağlantıdaki içerik bulunamadı ya da kaldırılmış.' }));
      }
    }
  }, [newsList, newsReady, classifiedList, adsReady, restaurantsList, restaurantsReady]);

  // Veri hiç gelmezse (bağlantı sorunu) bekleme sonsuza kadar sürmesin
  useEffect(() => {
    const t = setTimeout(() => {
      if (deepLinkRef.current) {
        deepLinkRef.current = null;
        setDeepLinkTick((x) => x + 1);
      }
    }, 10000);
    return () => clearTimeout(t);
  }, []);

  // 4. Durum değiştikçe Tarayıcı URL çubuğunu temiz / semantik adreslerle güncelle (Www.mutlularhaber.com/...)
  const isInitialUrlSync = useRef(true);
  useEffect(() => {
    if (deepLinkRef.current) return; // paylaşılan bağlantı çözülene kadar adresi değiştirme
    const activeModal = isCanliOpen
      ? 'canli'
      : isMuhtarlikOpen
      ? 'muhtarlik'
      : isKesintilerOpen
      ? 'kesintiler'
      : isJobsModalOpen
      ? 'isler'
      : undefined;
    const { path, title } = generateCanonicalPath({
      tab: currentTab,
      selectedRestaurant,
      selectedNews,
      selectedAd,
      modal: activeModal,
    });

    if (isInitialUrlSync.current) {
      isInitialUrlSync.current = false;
      syncUrlToBrowser(path, title, true); // İlk açılışta replaceState ile URL'yi temizle
    } else {
      syncUrlToBrowser(path, title, false); // Kullanıcı etkileşimlerinde pushState ile geçmişe yaz
    }
  }, [currentTab, selectedRestaurant, selectedNews, selectedAd, deepLinkTick, isCanliOpen, isMuhtarlikOpen, isKesintilerOpen, isJobsModalOpen]);

  // Action Handlers
  const handleOpenSearchWithQuery = (q: string) => {
    setSearchInitialQuery(q);
    setIsSearchOpen(true);
  };

  const handleSelectService = (service: any) => {
    if (service.isPharmacy || service.id === 'eczane') {
      setIsPharmacyOpen(true);
    } else if (service.id === 'saglik' || service.id === 'asm' || service.id === 'saglik-ocagi') {
      setIsSaglikOcagiOpen(true);
    } else if (service.id === 'kesinti' || service.id === 'buski' || service.id === 'uedas') {
      setIsKesintilerOpen(true);
    } else if (service.id === 'yemek') {
      setEsnafSectionDefaultMode('qr_menu');
      setCurrentTab('yemek');
    } else if (service.id === 'hizmet') {
      setIsQuoteWizardOpen(true);
    } else if (service.id === 'taksi' || service.id === 'ulasim') {
      setIsBusOpen(true);
    } else if (service.id === 'esnaf') {
      setEsnafSectionDefaultMode('magaza_vitrini');
      setCurrentTab('yemek');
    } else if (service.id === 'vefat') {
      setVefatModalInitialTab('vitrin');
      setIsVefatOpen(true);
    } else if (service.id === 'vasita') {
      const firstCar = classifiedList.find((c) => c.categoryType === 'vasita' || c.subCategory === 'arac') || classifiedList[0];
      if (firstCar) setSelectedAd(firstCar);
      else setCurrentTab('alim-satim');
    } else if (service.id === 'emlak') {
      const flat = classifiedList.find((c) => c.categoryType === 'emlak' || c.subCategory === 'ev') || classifiedList[0];
      if (flat) setSelectedAd(flat);
      else setCurrentTab('alim-satim');
    } else if (service.id === 'is-ilanlari') {
      setIsJobsModalOpen(true);
    } else {
      setGenericModalData({
        isOpen: true,
        title: `${service.title} Hizmetleri`,
        subtitle: 'Mutlular Plus Şehir Rehberi',
        content: (
          <p>
            {service.title} kategorisinde Mutlular ve çevresinde onaylı işletmeler, iletişim bilgileri ve fırsatlar listelenmektedir.
          </p>
        ),
      });
    }
  };

  const handleOpenBelediye = () => {
    setIsEBelediyeOpen(true);
  };

  const handleApplyJob = (job: JobItem) => {
    setIsJobsModalOpen(true);
  };

  const handleAddNewJob = (newJob: JobItem) => {
    if (requireLogin('İş ilanı vermek için giriş yapmalısınız.')) return;
    setJobList((prev) => [newJob, ...prev]);
    const notif: UserNotification = {
      id: `job-notif-${Date.now()}`,
      type: 'duyuru',
      title: `Yeni Eleman Talebi: ${newJob.title}`,
      message: `${newJob.company} yeni bir eleman ilanı açtı (${newJob.salary || newJob.type}).`,
      date: 'Az önce',
      read: false,
      badgeText: newJob.isUrgent ? 'ACİL ELEMAN' : 'İŞ İLANI',
      sender: newJob.company,
      actionTab: 'hizmet',
    };
    addPersonalNotif(notif);
  };

  const handleApplyJobToSystem = (jobId: string, application: JobApplication) => {
    const job = jobList.find((j) => j.id === jobId);
    if (!myUid || !job?.ownerUid) {
      window.dispatchEvent(new CustomEvent('mp-sync-error', { detail: 'Başvuru için giriş yapmalısınız.' }));
      return;
    }
    // Kişisel bilgiler özel koleksiyona yazılır
    setJobApplications((prev) => [
      { ...application, applicantUid: myUid, jobOwnerUid: job.ownerUid, status: 'beklemede' },
      ...prev,
    ]).then((ok) => {
      if (ok) notifyEvent('is-basvuru', { id: application.id });
    });
    // Herkese açık yalnızca sayaç artar
    updateDoc(fsDoc(db, 'plus_isler', jobId), { applicationCount: increment(1) }).catch(() => {});
  };

  const handleAddNewAd = (newAd: ClassifiedItem) => {
    if (requireLogin('İlan vermek için giriş yapmalısınız.')) return;
    // Yönetim ilanı doğrudan yayınlar; diğer kullanıcıların ilanları onay bekler
    setClassifiedList((prev) => [{ ...newAd, status: isContentStaff ? 'approved' : 'pending' }, ...prev]).then((ok) => {
      // Onay bekleyen ilan için yönetime bildirim gider
      if (ok) analitikOlay('funnel_ilan_gonder');
      if (ok && !isContentStaff) notifyEvent('ilan-bekliyor', { id: newAd.id });
    });
  };

  // Notification handlers
  const unreadNotificationCount = userNotifications.filter((n) => !n.read).length;
  const pendingMuhtarApplicationsCount = muhtarlikApplications.filter((a) => a.status === 'bekliyor').length;

  const handleNewMuhtarlikApplication = async (newApp: MuhtarlikApplication) => {
    // Başvuru kaydedilince yönetime / muhtara gerçek bildirim gider
    const ok = await setMuhtarlikApplications((prev) => [newApp, ...prev]);
    if (ok) notifyEvent('muhtarlik-basvuru', { id: newApp.id });
  };

  const handleUpdateMuhtarlikApplicationStatus = (
    id: string,
    newStatus: MuhtarlikApplication['status'],
    notes?: string
  ) => {
    const hedef = muhtarlikApplications.find((a) => a.id === id);
    const metin = (notes || '').trim();
    const yeniCevap = notes !== undefined && metin !== '' && metin !== (hedef?.officialNotes || '').trim();
    const simdi = Date.now();
    const durumAd: Record<MuhtarlikApplication['status'], string> = {
      bekliyor: 'beklemede',
      inceleniyor: 'inceleniyor',
      belediyeye_iletildi: 'Belediyeye iletildi',
      tamamlandi: 'çözüldü',
    };
    setMuhtarlikApplications((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              status: newStatus,
              officialNotes: notes !== undefined ? notes : item.officialNotes,
              updatedAt: new Date(simdi).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }),
              ...(yeniCevap ? { repliedAtMs: simdi, repliedBy: userProfile?.name || 'Muhtarlık' } : {}),
            }
          : item
      )
    ).then((ok) => {
      if (!ok) return;
      // Telefona push (Worker)
      notifyEvent('muhtarlik-durum', { id });
      // Uygulama içi bildirim: talep sahibinin bildirim kutusuna doğrudan yazılır (Worker'a bağlı değil)
      if (hedef?.ownerUid && hedef.ownerUid !== myUid) {
        const nid = `muhtarlik-${id}-${simdi}`.replace(/[^A-Za-z0-9_-]/g, '_');
        const d = new Date(simdi);
        const p2 = (n: number) => String(n).padStart(2, '0');
        const ilkSatir = metin.split('\n')[0].slice(0, 140);
        setDoc(fsDoc(db, 'plus_users', hedef.ownerUid, 'bildirimler', nid), {
          id: nid,
          type: 'muhtarlik',
          title: yeniCevap ? 'Muhtarınız talebinizi yanıtladı' : 'Muhtarlık talebiniz güncellendi',
          message: yeniCevap ? ilkSatir : `Talebinizin durumu: ${durumAd[newStatus]}.`,
          date: `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`,
          read: false,
          relatedId: id,
          actionTab: 'muhtarlik_talebim',
          createdAtMs: simdi,
          sender: 'Mahalle Muhtarlığı',
        }).catch(() => {});
      }
    });
  };

  const isAnnouncementId = (id: string) => announcements.some((a) => a.id === id);

  // Bildirim Merkezi açıkken yönetim bildirimleri "gördü" olarak sayılır (kişi başı bir kez)
  useEffect(() => {
    if (!myUid || currentTab !== 'profil' || profileSubTab !== 'bildirimler') return;
    announcements.forEach((a) => {
      if (isTrackedNotification(a.id)) markSeen(a.id, 'liste');
    });
  }, [myUid, currentTab, profileSubTab, announcements]);

  const handleMarkAsRead = (id: string) => {
    if (isAnnouncementId(id)) {
      setReadAnn((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
      return;
    }
    setUserNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: !n.read } : n))
    );
  };

  const handleMarkAllAsRead = () => {
    setReadAnn(announcements.map((a) => a.id));
    setUserNotifications((prev) => prev.map((n) => (n.read ? n : { ...n, read: true })));
  };

  const handleDeleteNotification = (id: string) => {
    if (isAnnouncementId(id)) {
      setHiddenAnn((prev) => [...prev, id]);
      return;
    }
    setUserNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const handleClearAllNotifications = () => {
    setHiddenAnn(announcements.map((a) => a.id));
    setUserNotifications([]);
  };

  // Admin moderation handlers
  const handleAdminApproveAd = (approvedAd: ClassifiedItem) => {
    // Mevcut kaydın durumu "onaylandı" olur (yeni kayıt oluşturulmaz)
    setClassifiedList((prev) =>
      prev.map((item) => (item.id === approvedAd.id ? { ...item, status: 'approved' as const } : item))
    ).then((ok) => {
      if (ok) notifyEvent('ilan-sonuc', { id: approvedAd.id });
    });
  };

  const handleAdminRejectAd = (adId: string) => {
    setClassifiedList((prev) =>
      prev.map((item) => (item.id === adId ? { ...item, status: 'rejected' as const } : item))
    ).then((ok) => {
      if (ok) notifyEvent('ilan-sonuc', { id: adId });
    });
  };

  const handleAdminDeleteAd = (adId: string) => {
    setClassifiedList((prev) => prev.filter((item) => item.id !== adId));
  };

  // Yazma tamamlanana kadar (fotoğraf yükleme + kayıt) bekleyebilsin diye sonucu (true/false) döndürür
  const handleAdminAddNewNews = (newNews: NewsItem) => setNewsList((prev) => [newNews, ...prev]);

  const handleAdminUpdateNews = (updatedNews: NewsItem) =>
    setNewsList((prev) => prev.map((item) => (item.id === updatedNews.id ? updatedNews : item)));

  const handleAdminDeleteNews = (newsId: string) => {
    setNewsList((prev) => prev.filter((item) => item.id !== newsId));
  };

  const handleAddNewObituary = (newOb: ObituaryItem) => {
    if (requireLogin('Vefat ilanı vermek için giriş yapmalısınız.')) return;
    setObituaryList((prev) => [newOb, ...prev]).then((ok) => {
      // Onay bekleyen vefat ilanı yönetime bildirilir
      if (ok) analitikOlay('funnel_vefat_gonder');
      if (ok && newOb.status === 'pending') notifyEvent('vefat-bekliyor', { id: newOb.id });
    });
  };

  const handleApproveObituary = async (obId: string) => {
    const ok = await setObituaryList((prev) =>
      prev.map((item) =>
        item.id === obId ? { ...item, status: 'approved', approvedBy: userProfile?.name || 'Yönetici / Editör' } : item
      )
    );
    // Onaylanınca tüm kullanıcılara vefat duyurusu gider
    if (ok) notifyEvent('vefat-yayin', { id: obId });
  };

  const handleRejectObituary = (obId: string) => {
    setObituaryList((prev) =>
      prev.map((item) => (item.id === obId ? { ...item, status: 'rejected' } : item))
    );
  };

  const handleDeleteObituary = (obId: string) => {
    setObituaryList((prev) => prev.filter((item) => item.id !== obId));
  };

  const applyMerchantDecision = (mId: string, decision: 'approved' | 'rejected') => {
    const merchant = merchantsList.find((m) => m.id === mId);
    setMerchantsList((prev) => prev.map((m) => (m.id === mId ? { ...m, status: decision } : m))).then((ok) => {
      if (ok) notifyEvent('esnaf-sonuc', { id: mId });
    });
    if (merchant?.storeId) {
      setRestaurantsList((prev) =>
        prev.map((r) => (r.id === merchant.storeId ? { ...r, approvalStatus: decision } : r))
      );
    }
    if (merchant?.ownerUid) {
      updateDoc(fsDoc(db, 'plus_users', merchant.ownerUid), {
        businessApproved: decision === 'approved',
      }).catch(() => {});
    }
  };

  const handleApproveMerchant = (mId: string) => applyMerchantDecision(mId, 'approved');

  const handleRejectMerchant = (mId: string) => applyMerchantDecision(mId, 'rejected');

  // Esnaf hesabı için işletme kaydı yoksa (ör. üyelikte esnaf seçilmişse) onay bekleyen kayıt oluştur
  useEffect(() => {
    if (!myUid || !userProfile || userProfile.role !== 'esnaf') return;
    if (!restaurantsReady || !merchantsReady) return;
    if (!userProfile.businessName) return;
    if (allRestaurants.some((r) => r.ownerUid === myUid)) return;
    const mode: BusinessTypeMode = userProfile.businessMode || 'magaza_vitrini';
    const storeId = `rest-${myUid}`;
    setRestaurantsList((prev) =>
      prev.some((r) => r.id === storeId)
        ? prev
        : [
            {
              id: storeId,
              approvalStatus: 'pending',
              slug: slugify(userProfile.businessName || 'isletme'),
              name: userProfile.businessName || 'İşletme',
              tag: userProfile.businessCategory || 'Esnaf',
              rating: 0,
              time: mode === 'qr_menu' ? 'QR Menü' : 'Mağaza',
              deliveryFee: mode === 'qr_menu' ? 'Masada Sipariş' : 'Mağazada Teslim',
              minOrder: 'Yeni işletme',
              image: '',
              category: mode === 'qr_menu' ? 'yemek' : 'diger',
              businessMode: mode,
              orderType: mode === 'qr_menu' ? 'online' : 'store_only',
              phone: userProfile.phone,
              address: userProfile.businessAddress,
              products: [],
              menu: [],
            } as RestaurantItem,
            ...prev,
          ]
    );
    setMerchantsList((prev) =>
      prev.some((m) => m.id === `merch-${myUid}`)
        ? prev
        : [
            {
              id: `merch-${myUid}`,
              storeId,
              businessName: userProfile.businessName || 'İşletme',
              category: userProfile.businessCategory || 'Esnaf',
              ownerName: userProfile.name,
              phone: userProfile.phone || '',
              address: userProfile.businessAddress || 'Mutlular Mah.',
              status: 'pending',
              date: 'Az önce',
            },
            ...prev,
          ]
    ).then((ok) => {
      if (ok) notifyEvent('esnaf-basvuru', { id: `merch-${myUid}` });
    });
  }, [myUid, userProfile?.role, userProfile?.businessName, restaurantsReady, merchantsReady, allRestaurants.length]);

  // Onay durumu işletme kaydından profile yansısın (yönetici onaylayınca esnaf panelinde görünür)
  useEffect(() => {
    if (!ownStore || !userProfile || userProfile.role !== 'esnaf') return;
    const ok = ownStore.approvalStatus === 'approved' || !ownStore.approvalStatus;
    if (userProfile.businessApproved !== ok) {
      setUserProfile((p) => (p ? { ...p, businessApproved: ok } : p));
    }
  }, [ownStore?.approvalStatus]);

  // Usta faaliyet alanları: profile kaydedilir ve alanlar herkese açılır/kapanır
  const handleUpdateUstaActivities = async (next: string[]) => {
    if (!myUid || !userProfile) return;
    const prevList = userProfile.activities || [];
    setUserProfile((p) => (p ? { ...p, activities: next } : p));
    try {
      await saveProfile(myUid, { ...userProfile, activities: next });
      await syncUstaFields(myUid, next, prevList);
      // Yeni alanlara abone ol, bırakılanlardan çık
      resyncPushTopics(prevList.filter((n) => !next.includes(n)));
    } catch {
      setUserProfile((p) => (p ? { ...p, activities: prevList } : p));
      window.dispatchEvent(new CustomEvent('mp-sync-error', { detail: 'Faaliyet alanları kaydedilemedi.' }));
    }
  };

  const handleRegisterBusiness = (data: RegisteredBusinessPayload) => {
    analitikOlay('funnel_esnaf_gonder');
    const initialProducts: StoreShowcaseProduct[] = [];
    const storeUid = userProfile?.uid || authUidRef.current;

    const newStore: RestaurantItem = {
      id: storeUid ? `rest-${storeUid}` : `rest-${Date.now()}`,
      approvalStatus: 'pending',
      slug: slugify(data.businessName),
      name: data.businessName,
      tag: data.category,
      rating: 0,
      time: data.businessMode === 'qr_menu' ? 'QR Menü' : 'Mağaza',
      deliveryFee: data.businessMode === 'qr_menu' ? 'Masada Sipariş' : 'Mağazada Deneme',
      minOrder: 'Yeni işletme',
      image: data.image || '',
      category: data.categoryKey,
      businessMode: data.businessMode,
      orderType: data.businessMode === 'qr_menu' ? 'online' : 'store_only',
      phone: data.phone,
      address: data.address,
      workingHours: data.workingHours,
      description: data.description,
      products: initialProducts,
      menu: initialProducts.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        discountPrice: p.discountPrice,
        desc: p.desc,
        image: p.image,
        category: p.category,
        inStock: p.inStock,
        stockStatus: p.stockStatus,
        stockCount: p.stockCount,
        sizes: p.sizes,
        badge: p.badge,
      })),
    };

    setRestaurantsList((prev) => {
      const filtered = prev.filter((r) => r.id !== newStore.id);
      return [newStore, ...filtered];
    });

    // Connect to Esnaf registration system
    const newMerchant: PendingMerchantItem = {
      id: storeUid ? `merch-${storeUid}` : `merch-${Date.now()}`,
      storeId: newStore.id,
      businessName: data.businessName,
      category: data.category,
      ownerName: data.ownerName,
      phone: data.phone,
      address: data.address,
      status: 'pending',
      date: 'Az önce',
    };
    setMerchantsList((prev) => [newMerchant, ...prev.filter((m) => m.id !== newMerchant.id)]).then((ok) => {
      if (ok) notifyEvent('esnaf-basvuru', { id: newMerchant.id });
    });

    // Update or activate user profile as esnaf
    const updatedProfile: UserProfile = {
      ...(userProfile as UserProfile),
      name: (userProfile && userProfile.name) || data.ownerName || 'İşletme Sahibi',
      phone: data.phone || userProfile?.phone,
      email: userProfile?.email,
      role: 'esnaf',
      roleLabel: 'Esnaf / İşletme',
      businessName: data.businessName,
      businessCategory: data.category,
      businessAddress: data.address,
      businessMode: data.businessMode,
      businessApproved: false,
      loginMethod: userProfile?.loginMethod || 'form',
    };

    setUserProfile(updatedProfile);
    if (authUidRef.current) {
      saveProfile(authUidRef.current, { ...updatedProfile, businessApproved: false }).catch(() => {});
    }
    setIsLoggedIn(true);
    window.dispatchEvent(new CustomEvent('mp-info', { detail: 'İşletme başvurunuz yönetime iletildi; onaylanınca vitrinde görünür.' }));
  };

  const handleSyncStoreProducts = useCallback(
    (
      storeName: string,
      products: StoreShowcaseProduct[],
      mode: BusinessTypeMode
    ) => {
      setRestaurantsList((prev) => {
        const matchesAny = prev.some((r) => !!userProfile?.uid && r.ownerUid === userProfile.uid);

        let nextList = prev;
        if (matchesAny) {
          nextList = prev.map((r) => {
            const matches = !!userProfile?.uid && r.ownerUid === userProfile.uid;
            if (matches) {
              return {
                ...r,
                businessMode: mode,
                products,
                menu: products.map((p) => ({
                  id: p.id,
                  name: p.name,
                  price: p.price,
                  discountPrice: p.discountPrice,
                  desc: p.desc,
                  image: p.image,
                  category: p.category,
                  inStock: p.inStock,
                  stockStatus: p.stockStatus,
                  stockCount: p.stockCount,
                  sizes: p.sizes,
                  badge: p.badge,
                })),
              };
            }
            return r;
          });
        }

        return nextList;
      });
    },
    [userProfile?.uid, userProfile?.businessName]
  );

  const handleUpdateStoreDetails = useCallback(
    (details: {
      storeName: string;
      category: string;
      businessMode: BusinessTypeMode;
      phone: string;
      address: string;
      workingHours: string;
      description: string;
      image?: string;
    }) => {
      setRestaurantsList((prev) => {
        const updated = prev.map((r) => {
          const isTarget = !!userProfile?.uid && r.ownerUid === userProfile.uid;
          if (isTarget) {
            return {
              ...r,
              name: details.storeName,
              tag: details.category,
              category: details.businessMode === 'qr_menu' ? ('yemek' as const) : ('giyim' as const),
              businessMode: details.businessMode,
              orderType: (details.businessMode === 'qr_menu' ? 'online' : 'store_only') as 'online' | 'store_only',
              phone: details.phone,
              address: details.address,
              workingHours: details.workingHours,
              description: details.description,
              image: details.image || r.image,
            };
          }
          return r;
        });

        return updated;
      });

      setUserProfile((prev) => {
        if (!prev) return null;
        const next: UserProfile = {
          ...prev,
          businessName: details.storeName,
          businessCategory: details.category,
          businessAddress: details.address,
          businessMode: details.businessMode,
          phone: details.phone || prev.phone,
        };
        if (authUidRef.current) {
          saveProfile(authUidRef.current, next).catch(() => {});
        }
        return next;
      });
    },
    [userProfile?.uid, userProfile?.businessName]
  );

  const handleSyncStoreCampaigns = useCallback(
    (campaigns: any[]) => {
      if (!userProfile?.uid) return;
      setRestaurantsList((prev) =>
        prev.map((r) => (r.ownerUid === userProfile.uid ? { ...r, campaigns } : r))
      );
    },
    [userProfile?.uid]
  );

  const handleAdminUpdateAd = (updatedAd: ClassifiedItem) => {
    setClassifiedList((prev) =>
      prev.map((item) => (item.id === updatedAd.id ? updatedAd : item))
    );
  };

  const handleNewQuoteCreated = (newReq: {
    id: string;
    category: string;
    subCategory: string;
    urgency: string;
    desc: string;
    address: string;
    phone: string;
    createdAt: string;
  }) => {
    const formattedRequest: UserQuoteRequest = {
      id: newReq.id || `req-${Date.now()}`,
      category: newReq.category,
      categoryId: hizmetAlaniId(newReq.category),
      subCategory: newReq.subCategory,
      status: 'beklemede',
      urgency: newReq.urgency,
      desc: newReq.desc,
      // Tam adres ve telefon herkese açık talep belgesine YAZILMAZ; özel alt belgede tutulur
      address: 'Mehmet Akif Mahallesi',
      createdAt: 'Az önce',
      ownerName: userProfile?.name || 'Mahalle Sakini',
      offersCount: 0,
      offers: [],
    };
    setUserQuotes((prev) => [formattedRequest, ...prev]).then((ok) => {
      // Talep kaydedilince YALNIZCA o hizmet alanındaki ustalara bildirim gider
      if (ok) {
        analitikOlay('funnel_hizmet_gonder');
        notifyEvent('talep-olustu', { id: formattedRequest.id });
        window.dispatchEvent(new CustomEvent('mp-info', { detail: 'Talebiniz yayınlandı; alandaki ustalara bildirildi.' }));
      }
    });
    if (myUid) {
      // İletişim bilgisi: yalnızca talep sahibi, yönetim ve teklifi kabul edilen usta okuyabilir
      setDoc(fsDoc(db, 'plus_talepler', formattedRequest.id, 'iletisim', 'bilgi'), {
        ownerUid: myUid,
        phone: newReq.phone,
        address: newReq.address,
      }).catch(() => {
        window.dispatchEvent(new CustomEvent('mp-sync-error', { detail: 'İletişim bilgisi kaydedilemedi.' }));
      });
    }
  };

  const handleAcceptOffer = (requestId: string, offer: MasterOffer) => {
    setUserQuotes((prev) =>
      prev.map((q) =>
        q.id === requestId
          ? {
              ...q,
              status: 'tamamlandi' as const,
              acceptedOffer: offer,
            }
          : q
      )
    ).then((ok) => {
      // Seçilen ustaya "teklifiniz kabul edildi", diğerlerine "talep sonuçlandı" bildirimi gider
      if (ok) {
        notifyEvent('teklif-kabul', { id: requestId });
        window.dispatchEvent(new CustomEvent('mp-info', { detail: 'Teklifi onayladınız; usta bilgilendirildi.' }));
      }
    });
  };

  const handleCancelQuoteRequest = (requestId: string) => {
    setUserQuotes((prev) => prev.filter((q) => q.id !== requestId));
  };

  const handleUstaSubmitOffer = (offerData: {
    requestId: string;
    customerName: string;
    price: string;
    estimatedTime: string;
    message: string;
  }) => {
    // Teklifi talebin üzerine gerçekten kaydet (talep sahibi anında görür)
    if (myUid) {
      const offer: MasterOffer = {
        id: `offer-${Date.now()}-${myUid.slice(0, 5)}`,
        ustaUid: myUid,
        masterTitle: userProfile?.name || 'Usta',
        price: offerData.price,
        estimatedTime: offerData.estimatedTime,
        message: offerData.message || 'Usta güvencesiyle kaliteli ve garantili hizmet.',
        phone: userProfile?.phone,
      };
      updateDoc(fsDoc(db, 'plus_talepler', offerData.requestId), {
        offers: arrayUnion(offer),
        offersCount: increment(1),
        status: 'teklif-geldi',
      })
        .then(() => {
          // Talep sahibine "teklif geldi" bildirimi (onay için) gider
          notifyEvent('teklif-verildi', { id: offerData.requestId, offerId: offer.id });
          window.dispatchEvent(new CustomEvent('mp-info', { detail: 'Teklifiniz talep sahibine iletildi.' }));
        })
        .catch(() => {
        window.dispatchEvent(new CustomEvent('mp-sync-error', { detail: 'Teklif gönderilemedi. Yetkinizi ve bağlantınızı kontrol edin.' }));
      });
    }
  };

  // ---------------------------------------------------------------------------
  // Giriş sonrası izinler: bildirim + konum. İzin verilmişse sessizce yenilenir.
  // ---------------------------------------------------------------------------
  const bildirimSorulduRef = useRef(false);
  const konumSorulduRef = useRef(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const showInfo = (msg: string) => {
    setInfoMsg(msg);
    setTimeout(() => setInfoMsg(null), 4000);
  };

  useEffect(() => {
    const onInfo = (e: Event) => showInfo(String((e as CustomEvent).detail || ''));
    window.addEventListener('mp-info', onInfo);
    return () => window.removeEventListener('mp-info', onInfo);
  }, []);

  /** Yönetim: tüm kayıtlı cihazlara gerçek push gönderir */
  const handleBroadcastPush = (
    title: string,
    body: string,
    actionTab = 'profil',
    relatedId?: string,
    subTab?: string,
    opts?: BroadcastOptions
  ) => {
    sendBroadcastPush(title, body, actionTab, relatedId, subTab, opts).then((r) => {
      if (r.ok) showInfo(broadcastSummary(r));
      else window.dispatchEvent(new CustomEvent('mp-sync-error', { detail: broadcastSummary(r) }));
    });
  };

  // Bildirim: izni olmayan her cihazdan (üye olsun olmasın) her ziyarette standart sistem penceresiyle istenir.
  // Konum: yalnızca üye (giriş yapmış) kişiden istenir. Özel pencere yok; doğrudan telefonun/tarayıcının izin penceresi çıkar.
  useEffect(() => {
    let alive = true;
    // Açılış ekranı/oturum yerleşsin diye kısa bekleme
    const timer = setTimeout(() => {
      (async () => {
        const notif = await getNotificationState();
        // İzin zaten verilmişse cihaz (üye olsun olmasın) sessizce kaydedilir/yenilenir
        refreshPushIfGranted();
        const loc = await getLocationPermissionState();
        if (loc === 'granted') requestLocation().catch(() => {});

        // Dokunma olmadan izin penceresi yalnız Chrome ailesinde ve uygulamada çıkar; Safari/Firefox/uygulama içi tarayıcılarda
        // pencere sessizce engellenir, orada ana sayfadaki "Bildirimleri aç" şeridi (dokunuşla) devreye girer.
        if (alive && !bildirimSorulduRef.current && notif !== 'granted' && notif !== 'unsupported' && otomatikIzinPenceresiUygun()) {
          bildirimSorulduRef.current = true;
          try {
            await askNotificationPermission();
          } catch {}
        }
        const konumGerek =
          loc === 'prompt' || loc === 'denied' || (loc === 'unknown' && !getCachedLocation(365 * 24 * 60 * 60 * 1000));
        if (alive && isLoggedIn && !konumSorulduRef.current && konumGerek) {
          konumSorulduRef.current = true;
          try {
            await requestLocation();
          } catch {}
        }
        izinDurumunuKaydet();
      })();
    }, 1200);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [isLoggedIn, myUid]);

  // ---------------------------------------------------------------------------
  // Geri tuşu: her zaman ana sayfaya döner; ana sayfadayken çıkış onayı sorar.
  // (Android uygulamasında donanım geri tuşu, mobil tarayıcıda geri düğmesi.)
  // ---------------------------------------------------------------------------
  const [isExitConfirmOpen, setIsExitConfirmOpen] = useState(false);

  const closeAllOverlays = () => {
    setIsAdminOpen(false);
    setIsSearchOpen(false);
    setIsLoginOpen(false);
    setIsBusinessRegisterOpenRaw(false);
    setIsLiveSupportOpen(false);
    setIsMenuOpen(false);
    setIsPharmacyOpen(false);
    setIsPrayersOpen(false);
    setIsNewsTipOpenRaw(false);
    setIsPollsOpen(false);
    setIsSecimOpen(false);
    setIsCanliOpen(false);
    setIsDavetOpen(false);
    setIsKursuOpen(false);
    setIsLostFoundOpen(false);
    setIsCampaignOpen(false);
    setIsEmergencyOpen(false);
    setIsCreditOpen(false);
    setIsQuoteWizardOpenRaw(false);
    setIsBusOpen(false);
    setIsMarketListingOpenRaw(false);
    setIsVefatOpen(false);
    setIsEBelediyeOpen(false);
    setIsSaglikOcagiOpen(false);
    setIsMuhtarlikOpen(false);
    setIsKesintilerOpen(false);
    setIsQuickActionOpen(false);
    setIsEsnafPaneliOpen(false);
    setIsUstaPaneliOpen(false);
    setIsEditorPanelOpen(false);
    setIsMahalleSakiniPaneliOpen(false);
    setIsJobsModalOpen(false);
    setIsQrScannerOpen(false);
    setSelectedNews(null);
    setSelectedRestaurant(null);
    setSelectedAd(null);
  };

  const handleBackPress = () => {
    const overlayOpen =
      isAdminOpen ||
    isSearchOpen ||
    isLoginOpen ||
    isBusinessRegisterOpen ||
    isLiveSupportOpen ||
    isMenuOpen ||
    isPharmacyOpen ||
    isPrayersOpen ||
    isNewsTipOpen ||
    isPollsOpen ||
    isSecimOpen ||
    isCanliOpen ||
    isDavetOpen ||
    isKursuOpen ||
    isLostFoundOpen ||
    isCampaignOpen ||
    isEmergencyOpen ||
    isCreditOpen ||
    isQuoteWizardOpen ||
    isBusOpen ||
    isMarketListingOpen ||
    isVefatOpen ||
    isEBelediyeOpen ||
    isSaglikOcagiOpen ||
    isMuhtarlikOpen ||
    isKesintilerOpen ||
    isQuickActionOpen ||
    isEsnafPaneliOpen ||
    isUstaPaneliOpen ||
    isEditorPanelOpen ||
    isMahalleSakiniPaneliOpen ||
    isJobsModalOpen ||
    isQrScannerOpen ||
      !!selectedNews ||
      !!selectedRestaurant ||
      !!selectedAd;
    if (isExitConfirmOpen) {
      setIsExitConfirmOpen(false);
      return;
    }
    if (overlayOpen || currentTab !== 'anasayfa') {
      closeAllOverlays();
      setCurrentTab('anasayfa');
      return;
    }
    setIsExitConfirmOpen(true);
  };

  // Dinleyiciler her zaman güncel durumu görsün diye son sürümü ref'te tutarız
  const backHandlerRef = useRef(handleBackPress);
  const exitingRef = useRef(false);
  const startHistoryLenRef = useRef(typeof window !== 'undefined' ? window.history.length : 1);
  backHandlerRef.current = handleBackPress;

  useEffect(() => {
    // Android uygulaması: donanım geri tuşu (native.ts bu olayı gönderir)
    const onNativeBack = () => backHandlerRef.current();
    window.addEventListener('mp-back', onNativeBack);

    // Mobil tarayıcı: geri düğmesini yakala (geçmişe bir "bekçi" kaydı ekleyip her basışta yeniden koy)
    let onPop: (() => void) | null = null;
    if (!isNative()) {
      const guard = () =>
        window.history.pushState({ mpGuard: true }, '', window.location.pathname + window.location.search);
      guard();
      onPop = () => {
        if (exitingRef.current) return; // çıkış sırasında geri tuşunu yakalama
        backHandlerRef.current();
        guard();
      };
      window.addEventListener('popstate', onPop);
    }
    return () => {
      window.removeEventListener('mp-back', onNativeBack);
      if (onPop) window.removeEventListener('popstate', onPop);
    };
  }, []);

  const confirmExit = () => {
    setIsExitConfirmOpen(false);
    if (isNative()) {
      exitNativeApp();
      return;
    }
    // Tarayıcıda uygulamayı kapatma yetkimiz yoktur; en iyi çaba:
    // 1) bu sekmede biriktirdiğimiz geçmiş kayıtlarının hepsini geri sar (öncesindeki sayfaya dön)
    // 2) geri gidilecek sayfa yoksa sekmeyi kapatmayı dene, olmazsa boş sayfaya geç
    exitingRef.current = true;
    const depth = Math.max(1, window.history.length - startHistoryLenRef.current + 1);
    window.history.go(-depth);
    setTimeout(() => {
      try {
        window.close();
      } catch {}
      setTimeout(() => {
        exitingRef.current = false;
        if (document.visibilityState === 'visible') window.location.replace('about:blank');
      }, 500);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-neutral-200/90 text-neutral-800 flex flex-col items-center justify-start antialiased py-0 sm:py-4">
      {/* Bilgi mesajı (başarılı işlem) */}
      {infoMsg && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] max-w-[92vw] bg-emerald-600 text-white text-[12px] font-bold px-4 py-2.5 rounded-2xl shadow-xl">
          {infoMsg}
        </div>
      )}

      {/* Çıkış onayı (ana sayfada geri tuşu) */}
      {isExitConfirmOpen && (
        <div className="fixed inset-0 z-[400] bg-black/55 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl p-5 w-full max-w-xs shadow-2xl text-center space-y-3">
            <h3 className="text-[16px] font-black text-neutral-900">Uygulamadan çıkılsın mı?</h3>
            <p className="text-[12px] text-neutral-500">Çıkmak istediğinize emin misiniz?</p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsExitConfirmOpen(false)}
                className="bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-black text-[13px] rounded-xl py-2.5"
              >
                Hayır
              </button>
              <button
                type="button"
                onClick={confirmExit}
                className="bg-rose-600 hover:bg-rose-700 text-white font-black text-[13px] rounded-xl py-2.5"
              >
                Evet, Çık
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Veri okuma hataları: yalnızca yönetime teknik ayrıntı gösterilir */}
      {isStaffRole && Object.keys(loadErrors).length > 0 && (
        <div className="fixed top-0 inset-x-0 z-[99] bg-amber-500 text-neutral-900 text-[11px] font-bold px-3 py-1.5 text-center">
          Veri okunamadı: {Object.entries(loadErrors).map(([k, v]) => `${k} (${v})`).join(', ')}. Firestore kurallarının son sürümü yayınlanmış mı kontrol edin.
        </div>
      )}

      {/* Senkron / yetki hata şeridi */}
      {syncError && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] max-w-[92vw] bg-rose-600 text-white text-[12px] font-bold px-4 py-2.5 rounded-2xl shadow-xl">
          {syncError}
        </div>
      )}
      {/* Top Preview Bar for Desktop */}
      <div className="hidden sm:flex md:hidden items-center justify-between w-full max-w-md px-4 py-1.5 mb-2 bg-neutral-900 text-white rounded-xl shadow-md text-xs font-semibold">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-rose-400" />
          <span>Mutlular Plus • Mobil Görünüm</span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-neutral-300">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          <span>Şehrin Dijital Merkezi</span>
        </div>
      </div>

      {/* Main App Container */}
      <div className="w-full max-w-md md:max-w-[calc(46rem+88px)] md:pl-[88px] bg-neutral-100 min-h-screen sm:min-h-[920px] md:min-h-screen sm:rounded-[36px] md:rounded-none sm:shadow-2xl md:shadow-[0_0_40px_rgba(0,0,0,0.08)] sm:border-[6px] md:border-0 sm:border-neutral-900 overflow-hidden flex flex-col relative transition-all duration-300">
        {/* Android Native Heads-Up Push Notification Banner */}
        <AndroidHeadsUpNotification
          onNavigateTab={(tab, subTab, relatedId, title) => {
            if (handleSpecialNotificationNav(tab, subTab, relatedId, title)) return;
            handleGenericNotificationNav(tab, subTab);
          }}
        />

        {/* Mobile App Header */}
        <Header
          currentTab={currentTab}
          onOpenNotifications={() => {
            if (!isLoggedIn) {
              promptLogin('Bildirimlerinizi görmek için giriş yapmalısınız.');
              return;
            }
            closeAllOverlays();
            setProfileSubTab('bildirimler');
            setCurrentTab('profil');
          }}
          onOpenLogin={() => setIsLoginOpen(true)}
          onOpenProfile={() => setCurrentTab('profil')}
          onOpenMenu={() => setIsMenuOpen(true)}
          onOpenAdmin={() => setIsAdminOpen(true)}
          onOpenMuhtar={() => {
            setMuhtarlikInitialTab(currentRole === 'muhtar' ? 'basvurular' : 'iletisim');
            setIsMuhtarlikOpen(true);
          }}
          pendingMuhtarApplicationsCount={pendingMuhtarApplicationsCount}
          onGoHome={() => {
            setCurrentTab('anasayfa');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          isLoggedIn={isLoggedIn}
          userProfile={userProfile}
          unreadNotificationCount={unreadNotificationCount}
        />

        {/* Dynamic Screen Content */}
        <main className="flex-1 pb-24 md:pb-8 overflow-y-auto">
          {currentTab === 'anasayfa' && (
            <div className="space-y-3.5 pb-6">
              {/* 0. Bildirim şeridi: izin verilmemişse en üstte, dokununca gerçek izin penceresi açılır */}
              <div className="px-3 pt-2 empty:hidden">
                <BildirimSeridi />
              </div>
              {/* 1. Haber Vitrini (Görsel Ön Planda, Yazı Görseli Kapatmaz, Mutlular Plus Renkleri) */}
              <HaberVitrini
                newsList={newsList}
                banners={heroBanners}
                onSelectNews={(news) => setSelectedNews(news)}
                userProfile={userProfile}
                onOpenEsnafPaneli={() => setIsEsnafPaneliOpen(true)}
                secim={secim}
                onOpenSecim={() => setIsSecimOpen(true)}
              />

              {/* 2. Arama Kutucuğu (Play Store & App Store kaldırılıp buraya taşındı) */}
              <HomepageSearchBar onSearch={handleOpenSearchWithQuery} />

              {/* 3. Canlı TV kısayolu */}
              <CanliTvBar canli={canli} onOpenCanliTv={openCanliYayin} />

              {/* 3b. Mahalle anketi */}
              <HomePollCard
                polls={polls}
                myVotes={myVotes}
                onVote={handleVotePoll}
                onOpenAll={() => {
                  setFocusPollId(undefined);
                  setIsPollsOpen(true);
                }}
              />

              {/* 4. Popüler Hizmetler Grid */}
              <PopularServices
                services={POPULAR_SERVICES.filter((s) => s.id !== 'esnaf' && s.id !== 'hizmet')}
                onSelectService={handleSelectService}
                onViewAll={() => setIsSearchOpen(true)}
              />

              {/* 5. Promotional Car Classified Banner */}
              <PromoCarBanner
                onExploreCars={() => setCurrentTab('alim-satim')}
              />

              {/* 6. Mutlular Canlı TV (YouTube Canlı Yayın) Card */}
              <CampusCard
                onOpenCampus={() => openCanliYayin()}
                onOpenCanliTv={() => openCanliYayin()}
              />

              {/* 8. Şehir Hizmetleri (E-Belediye, 112 Acil, Namaz, Bursakart, ASM, Muhtarlık) */}
              <CityServices
                onOpenBelediye={handleOpenBelediye}
                onOpenEmergency={() => setIsEmergencyOpen(true)}
                onOpenPrayers={() => setIsPrayersOpen(true)}
                onOpenMuhtar={() => {
                  setMuhtarlikInitialTab(currentRole === 'muhtar' ? 'basvurular' : 'iletisim');
                  setIsMuhtarlikOpen(true);
                }}
                onOpenBus={() => setIsBusOpen(true)}
                onOpenSaglikOcagi={() => setIsSaglikOcagiOpen(true)}
                onOpenKesintiler={() => setIsKesintilerOpen(true)}
              />

              {/* 10. Resmi & Kurumsal (Mehmet Akif Mahalle Muhtarlığı İletişim Modülü) */}
              <OfficialSection
                onOpenMuhtar={() => {
                  setMuhtarlikInitialTab(currentRole === 'muhtar' ? 'basvurular' : 'iletisim');
                  setIsMuhtarlikOpen(true);
                }}
                onSelectItem={(title) => {
                  if (title === 'Etkinlikler') {
                    setIsDavetOpen(true);
                  } else if (title.includes('Muhtar')) {
                    setMuhtarlikInitialTab(currentRole === 'muhtar' ? 'basvurular' : 'iletisim');
                    setIsMuhtarlikOpen(true);
                  } else {
                    setGenericModalData({
                      isOpen: true,
                      title: `${title}`,
                      subtitle: 'Resmi Kurumlar & İletişim',
                      content: (
                        <p>
                          Bursa Osmangazi {title} bilgileri, çalışma saatleri ve resmi detaylarına kolayca ulaşın.
                        </p>
                      ),
                    });
                  }
                }}
                onViewAll={() => setIsSearchOpen(true)}
              />

              {/* 12. Hava Durumu Widget */}
              <WeatherWidget
                onShowFullForecast={() => {
                  setGenericModalData({
                    isOpen: true,
                    title: 'Mutlular 7 Günlük Hava Tahmini',
                    subtitle: 'Meteoroloji Genel Müdürlüğü Verileri',
                    content: (
                      <div className="space-y-2 text-[12px]">
                        <p>Hafta boyunca Mutlular ve çevresinde parçalı bulutlu ve ılık sonbahar havası beklenmektedir.</p>
                        <div className="p-2 bg-neutral-50 rounded-lg">Cuma: 25° / 8° Açık</div>
                        <div className="p-2 bg-neutral-50 rounded-lg">Cumartesi: 26° / 12° Güneşli</div>
                        <div className="p-2 bg-neutral-50 rounded-lg">Pazar: 23° / 11° Parçalı Bulutlu</div>
                      </div>
                    ),
                  });
                }}
              />

              {/* 13. Haberler & Kayıplar */}
              <NewsSection
                news={newsList}
                obituaries={obituaryList.filter((o) => o.status === 'approved')}
                onOpenNewsDetail={(n) => setSelectedNews(n)}
                onOpenAllNews={() => setSelectedNews(newsList[0])}
                onOpenVefat={() => setIsVefatOpen(true)}
              />

              {/* 14. Öne Çıkan İlanlar (Uno & Daire) */}
              <FeaturedClassifieds
                ads={classifiedList}
                onSelectAd={(ad) => setSelectedAd(ad)}
                onViewAll={() => setCurrentTab('alim-satim')}
              />

              {/* 15. İş Dünyası */}
              <JobsSection
                jobs={jobList}
                onApplyJob={handleApplyJob}
                onViewAll={() => setIsJobsModalOpen(true)}
                onOpenCreateJob={() => setIsJobsModalOpen(true)}
              />

              {/* 16. Esnaf & Mağazalar (Yemek, Giyim, Şarküteri vb.) */}
              <FoodSection
                restaurants={restaurantsList}
                title="Esnaf & Mağazalar"
                defaultMode={esnafSectionDefaultMode}
                userProfile={userProfile}
                onOpenEsnafPaneli={() => setIsEsnafPaneliOpen(true)}
                onOpenQrScanner={() => setIsQrScannerOpen(true)}
                onOrderRestaurant={(r, tableNo, mode) => {
                  setSelectedRestaurant(r);
                  if (tableNo) setSelectedTableForModal(tableNo);
                  if (mode) setSelectedModeForStoreModal(mode);
                }}
                onOpenParaPuan={() => setIsCreditOpen(true)}
                onOpenBusinessRegister={() => setIsBusinessRegisterOpen(true)}
                onViewAll={() => setCurrentTab('yemek')}
              />
            </div>
          )}

          {/* Haber Tab (Haber Vitrini & Haberler) */}
          {currentTab === 'haber' && (
            <HaberScreen
              newsList={newsList}
              obituaryList={obituaryList.filter((o) => o.status === 'approved')}
              onSelectNews={(news) => setSelectedNews(news)}
              onOpenNewsTip={() => setIsNewsTipOpen(true)}
            />
          )}

          {/* Alım Satım Tab (Exact Screenshot Layout) */}
          {currentTab === 'alim-satim' && (
            <AlimSatimScreen
              items={classifiedList}
              onSelectItem={(item) => setSelectedAd(item)}
              onOpenCreateAd={() => setIsMarketListingOpen(true)}
            />
          )}

          {/* MP Central Hub Tab */}
          {currentTab === 'mp-hub' && (
            <div className="p-4 space-y-4">
              <div className="text-center py-4 bg-gradient-to-b from-neutral-900 to-rose-950 text-white rounded-3xl shadow-lg p-5">
                <div className="w-14 h-14 rounded-2xl bg-white text-neutral-900 mx-auto flex items-center justify-center font-black text-2xl shadow-md mb-2">
                  <span>M</span>
                  <span className="text-rose-600">P</span>
                </div>
                <h2 className="text-lg font-black tracking-tight">MUTLULAR PLUS HUB</h2>
                <p className="text-[11px] text-white/80 font-medium mt-1">
                  Şehrin Tüm Dijital Servisleri Tek Bir Merkezde
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setIsQuoteWizardOpen(true)}
                  className="bg-white p-3.5 rounded-2xl border border-neutral-200 shadow-xs text-left hover:border-amber-400 transition"
                >
                  <span className="text-xl">🛠️</span>
                  <div className="font-extrabold text-[13px] text-neutral-900 mt-1">Hizmet İste</div>
                  <div className="text-[10px] text-neutral-500">Usta bul & teklif al</div>
                </button>

                <button
                  onClick={() => setIsMarketListingOpen(true)}
                  className="bg-white p-3.5 rounded-2xl border border-neutral-200 shadow-xs text-left hover:border-emerald-400 transition"
                >
                  <span className="text-xl">🛍️</span>
                  <div className="font-extrabold text-[13px] text-neutral-900 mt-1">İlan Ver</div>
                  <div className="text-[10px] text-neutral-500">Pazar, oto ve emlak vitrini</div>
                </button>

                <button
                  onClick={() => setIsEmergencyOpen(true)}
                  className="bg-white p-3.5 rounded-2xl border border-neutral-200 shadow-xs text-left hover:border-rose-400 transition"
                >
                  <span className="text-xl">🚨</span>
                  <div className="font-extrabold text-[13px] text-neutral-900 mt-1">112 Acil</div>
                  <div className="text-[10px] text-neutral-500">Hızlı acil çağrı</div>
                </button>

                <button
                  onClick={() => setIsCreditOpen(true)}
                  className="bg-white p-3.5 rounded-2xl border border-neutral-200 shadow-xs text-left hover:border-rose-400 transition"
                >
                  <span className="text-xl">🎁</span>
                  <div className="font-extrabold text-[13px] text-neutral-900 mt-1">Para Puan</div>
                  <div className="text-[10px] text-neutral-500">Bakiye & harcama</div>
                </button>

                <button
                  onClick={() => setIsBusOpen(true)}
                  className="bg-white p-3.5 rounded-2xl border border-neutral-200 shadow-xs text-left hover:border-blue-400 transition"
                >
                  <span className="text-xl">🚌</span>
                  <div className="font-extrabold text-[13px] text-neutral-900 mt-1">Otobüs Saatleri</div>
                  <div className="text-[10px] text-neutral-500">Şehir içi seferler</div>
                </button>

                <button
                  onClick={() => setIsBusinessRegisterOpen(true)}
                  className="bg-white p-3.5 rounded-2xl border border-neutral-200 shadow-xs text-left hover:border-amber-400 transition"
                >
                  <span className="text-xl">🏪</span>
                  <div className="font-extrabold text-[13px] text-neutral-900 mt-1">Esnaf Kayıt</div>
                  <div className="text-[10px] text-neutral-500">Dükkanını vitrine taşı</div>
                </button>

                <button
                  onClick={() => {
                    setVefatModalInitialTab('ilan-ver');
                    setIsVefatOpen(true);
                  }}
                  className="bg-white p-3.5 rounded-2xl border border-neutral-200 shadow-xs text-left hover:border-neutral-900 transition group"
                >
                  <span className="text-xl">🕊️</span>
                  <div className="font-extrabold text-[13px] text-neutral-900 mt-1 group-hover:text-rose-600 transition">Vefat İlanı Ver</div>
                  <div className="text-[10px] text-neutral-500">Cenaze & taziye paylaş</div>
                </button>
              </div>
            </div>
          )}

          {/* Esnaf Tab */}
          {currentTab === 'yemek' && (
            <div className="p-3 space-y-3">
              <FoodSection
                restaurants={restaurantsList}
                title="Esnaf Vitrini & Çarşı"
                defaultMode={esnafSectionDefaultMode}
                userProfile={userProfile}
                onOpenEsnafPaneli={() => setIsEsnafPaneliOpen(true)}
                onOpenQrScanner={() => setIsQrScannerOpen(true)}
                onOrderRestaurant={(r, tableNo, mode) => {
                  setSelectedRestaurant(r);
                  if (tableNo) setSelectedTableForModal(tableNo);
                  if (mode) setSelectedModeForStoreModal(mode);
                }}
                onOpenParaPuan={() => setIsCreditOpen(true)}
                onOpenBusinessRegister={() => setIsBusinessRegisterOpen(true)}
              />
            </div>
          )}

          {/* Hizmet Tab (Hizmet Faaliyetleri & Teklif Sistemi) */}
          {currentTab === 'hizmet' && (
            <HizmetScreen
              activeFields={activeFields}
              onOpenQuoteWizard={() => {
                setQuotePrefill(null);
                setIsQuoteWizardOpen(true);
              }}
              onOpenQuoteWithService={(cat, subCat) => {
                setQuotePrefill({ category: cat, subCategory: subCat });
                setIsQuoteWizardOpen(true);
              }}
              onOpenLiveSupport={() => setIsLiveSupportOpen(true)}
            />
          )}

          {/* Profil Tab: Mutlular Plus Profil & Vasıf Merkezi */}
          {currentTab === 'profil' && (
            <div className="p-3 sm:p-4 space-y-3 pb-24">
              {/* Top Navigation Bar: Back to Home */}
              <div className="flex items-center justify-between pb-0.5">
                <button
                  onClick={() => {
                    setCurrentTab('anasayfa');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-700 hover:text-rose-600 active:scale-95 transition bg-white px-3 py-1.5 rounded-xl border border-neutral-200/90 shadow-2xs group"
                >
                  <Home className="w-3.5 h-3.5 text-rose-600 group-hover:scale-110 transition-transform" />
                  <span>← Anasayfaya Dön</span>
                </button>
                <span className="text-[10.5px] font-bold text-neutral-400 uppercase tracking-wider">
                  Kullanıcı & Vasıf Alanı
                </span>
              </div>

              {/* Profile Segmented Sub-Tab Header */}
              <div className="bg-neutral-200/80 p-1 rounded-2xl flex items-center gap-1">
                <button
                  onClick={() => setProfileSubTab('profil')}
                  className={`flex-1 py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1 min-w-0 ${
                    profileSubTab === 'profil'
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <User className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Profil</span>
                </button>

                <button
                  onClick={() => setProfileSubTab('tekliflerim')}
                  className={`flex-1 py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1 min-w-0 ${
                    profileSubTab === 'tekliflerim'
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="truncate">Tekliflerim</span>
                  {userQuotes.some((q) => q.status === 'teklif-geldi') && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping shrink-0" />
                  )}
                  <span className="text-[10px] bg-amber-100 text-amber-800 font-extrabold px-1.5 py-0.2 rounded-full shrink-0">
                    {userQuotes.length}
                  </span>
                </button>

                <button
                  onClick={() => setProfileSubTab('bildirimler')}
                  className={`flex-1 py-2 px-2 rounded-xl text-xs font-black transition flex items-center justify-center gap-1 min-w-0 relative ${
                    profileSubTab === 'bildirimler'
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  <div className="relative shrink-0">
                    <Bell className={`w-3.5 h-3.5 ${unreadNotificationCount > 0 ? 'text-rose-600' : 'text-neutral-600'}`} />
                    {unreadNotificationCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-600 animate-pulse ring-2 ring-white" />
                    )}
                  </div>
                  <span className="truncate">Bildirimler</span>
                  {unreadNotificationCount > 0 && (
                    <span className="text-[9.5px] bg-rose-600 text-white font-extrabold px-1.5 py-0.2 rounded-full animate-pulse shadow-xs shrink-0">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>
              </div>

              {profileSubTab === 'bildirimler' ? (
                <BildirimMerkeziView
                  notifications={userNotifications}
                  onMarkAsRead={handleMarkAsRead}
                  onMarkAllAsRead={handleMarkAllAsRead}
                  onDeleteNotification={handleDeleteNotification}
                  onClearAll={handleClearAllNotifications}
                  onLoadMore={() => setBildirimLimit((l) => l + 50)}
                  canLoadMore={personalNotifs.length >= bildirimLimit || announcements.length >= bildirimLimit}
                  onNavigateToQuotes={(relatedId) => {
                    setProfileSubTab('tekliflerim');
                  }}
                  onNavigateToClassifieds={() => {
                    setCurrentTab('alim-satim');
                  }}
                  onNavigateTab={(tab, subTab, relatedId, title) => {
                    if (handleSpecialNotificationNav(tab, subTab, relatedId, title)) return;
                    handleGenericNotificationNav(tab, subTab);
                  }}
                />
              ) : profileSubTab === 'tekliflerim' ? (
                <TekliflerimView
                  quotes={userQuotes}
                  onOpenCreateQuote={() => {
                    setQuotePrefill(null);
                    setIsQuoteWizardOpen(true);
                  }}
                  onAcceptOffer={handleAcceptOffer}
                  onCancelRequest={handleCancelQuoteRequest}
                />
              ) : (
                <>
                  {/* 1. Profile User Card */}
              <div className="bg-white rounded-3xl p-4 border border-neutral-200/90 shadow-xs relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative">
                      <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-neutral-900 to-rose-700 text-white flex items-center justify-center font-black text-xl shadow-md overflow-hidden">
                        {userProfile?.avatar && isLoggedIn ? (
                          <img
                            src={userProfile.avatar}
                            alt={userProfile.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{userName ? userName.charAt(0).toUpperCase() : 'M'}</span>
                        )}
                      </div>
                      {isLoggedIn && userProfile && (
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white border border-neutral-200 flex items-center justify-center shadow-2xs">
                          {userProfile.loginMethod === 'google' ? (
                            <svg className="w-3 h-3" viewBox="0 0 24 24">
                              <path
                                fill="#4285F4"
                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                              />
                              <path
                                fill="#34A853"
                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                              />
                              <path
                                fill="#FBBC05"
                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                              />
                              <path
                                fill="#EA4335"
                                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                              />
                            </svg>
                          ) : (
                            <PhoneCall className="w-2.5 h-2.5 text-rose-600" />
                          )}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-black text-[15px] text-neutral-900 leading-tight truncate">
                        {isLoggedIn && userProfile ? userProfile.name : 'Misafir Kullanıcı'}
                      </h3>
                      <div className="text-[11px] text-neutral-500 font-medium truncate mt-0.5">
                        {isLoggedIn && userProfile
                          ? userProfile.email || userProfile.phone || 'Giriş yapıldı'
                          : 'Giriş yapılmadı'}
                      </div>
                      {/* Active Vasıf Pill */}
                      <div className="mt-1 flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border uppercase tracking-wider flex items-center gap-1 ${
                            ROLE_CONFIGS[currentRole]?.badgeBg
                          } ${ROLE_CONFIGS[currentRole]?.badgeText} ${
                            ROLE_CONFIGS[currentRole]?.badgeBorder
                          }`}
                        >
                          <span>{ROLE_CONFIGS[currentRole]?.icon}</span>
                          <span>{ROLE_CONFIGS[currentRole]?.title}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {!isLoggedIn || !userProfile ? (
                    <button
                      onClick={() => setIsLoginOpen(true)}
                      className="bg-rose-600 text-white text-[12px] font-bold px-3.5 py-2 rounded-xl shadow-xs hover:bg-rose-700 active:scale-95 transition"
                    >
                      Giriş Yap
                    </button>
                  ) : (
                    <button
                      onClick={handleLogout}
                      className="text-neutral-400 hover:text-rose-600 p-2 rounded-xl hover:bg-rose-50 transition flex items-center gap-1 text-[11px] font-bold"
                      title="Çıkış Yap"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Çıkış</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Gizlilik ve hesap (Google Play: gizlilik politikası + uygulama içi hesap silme) */}
              <div className="bg-white rounded-2xl border border-neutral-200/90 px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] font-bold">
                <a
                  href={PRIVACY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-neutral-500 hover:text-rose-600 underline underline-offset-2"
                >
                  Gizlilik Politikası
                </a>
                {isLoggedIn && userProfile && (
                  <button
                    onClick={() => setIsDeleteAccountOpen(true)}
                    className="text-neutral-400 hover:text-rose-600 transition"
                  >
                    Hesabımı Sil
                  </button>
                )}
              </div>

              {/* 2. Aktif Hesap Rolü & Vasıf Bilgisi (Hesap hangi rol ile açıldı ise o aktif gözükür) */}
              <div className="bg-white rounded-3xl border border-neutral-200/90 p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                  <div className="text-[11px] font-black text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-rose-600" />
                    <span>Tanımlı Hesap Rolü</span>
                  </div>
                  <span
                    className={`text-[9.5px] font-black px-2 py-0.5 rounded-md uppercase border ${
                      ROLE_CONFIGS[currentRole]?.badgeBg
                    } ${ROLE_CONFIGS[currentRole]?.badgeText} ${
                      ROLE_CONFIGS[currentRole]?.badgeBorder
                    }`}
                  >
                    Aktif
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-neutral-900 text-white flex items-start gap-3 shadow-sm">
                  <span className="text-2xl mt-0.5 shrink-0">{ROLE_CONFIGS[currentRole]?.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="text-[13px] font-black text-white truncate">
                        {ROLE_CONFIGS[currentRole]?.title}
                      </h4>
                      <span className="text-[10px] text-emerald-400 font-bold shrink-0 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Aktif
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-300 font-medium mt-0.5">
                      {ROLE_CONFIGS[currentRole]?.desc}
                    </p>
                    <div className="mt-2 text-[10px] text-neutral-400 border-t border-neutral-800 pt-1.5 flex items-center justify-between">
                      <span>
                        {isLoggedIn
                          ? 'Hesap kayıtlı vasfınızla aktif durumdadır.'
                          : 'Giriş yaptığınızda hesap rolünüz otomatik yüklenir.'}
                      </span>
                      <button
                        onClick={() => setIsLoginOpen(true)}
                        className="text-rose-400 hover:text-rose-300 font-bold text-[10.5px] flex items-center gap-0.5 ml-2"
                      >
                        <span>Hesap Değiştir</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Aktif Vasıf Yetkileri & Özel Aksiyon Paneli */}
              <div className="bg-white rounded-3xl border border-neutral-200/90 p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">
                      {ROLE_CONFIGS[currentRole]?.icon}
                    </span>
                    <div>
                      <h4 className="text-[13px] font-black text-neutral-900 leading-tight">
                        {ROLE_CONFIGS[currentRole]?.title} Yetkileri
                      </h4>
                      <p className="text-[10px] text-neutral-500 font-medium">
                        Bu vasıf ile kullanabileceğiniz özellikler
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[9.5px] font-black px-2 py-0.5 rounded-md uppercase border ${
                      ROLE_CONFIGS[currentRole]?.badgeBg
                    } ${ROLE_CONFIGS[currentRole]?.badgeText} ${
                      ROLE_CONFIGS[currentRole]?.badgeBorder
                    }`}
                  >
                    Aktif
                  </span>
                </div>

                {/* Permissions List */}
                <div className="grid grid-cols-2 gap-1.5">
                  {ROLE_CONFIGS[currentRole]?.permissions.map((perm, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 p-2 rounded-xl bg-neutral-50 text-[11px] font-bold text-neutral-800"
                    >
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{perm}</span>
                    </div>
                  ))}
                </div>

                {/* Role Specific Fast Action Buttons */}
                <div className="pt-1 space-y-1.5">
                  {currentRole === 'mahalle-sakini' && (
                    <div className="space-y-2">
                      <button
                        onClick={() => setIsMahalleSakiniPaneliOpen(true)}
                        className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-emerald-950 via-slate-900 to-neutral-900 text-white font-extrabold text-[12px] text-left transition flex items-center justify-between shadow-sm border border-emerald-500/40 hover:scale-[1.01] active:scale-98"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
                            <Home className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-[12px] font-black text-white flex items-center gap-1.5">
                              <span>Mahalle Sakini Dijital Yönetim Masası</span>
                              <span className="bg-emerald-600 text-white text-[8px] font-black px-1.5 py-0.2 rounded uppercase">
                                TAM EKRAN
                              </span>
                            </div>
                            <div className="text-[10px] text-emerald-200/90 font-normal">
                              Muhtarlık taleplerim, usta tekliflerim, pazar ilanlarım ve mahalle rehberim
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-emerald-400" />
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setIsMahalleSakiniPaneliOpen(true)}
                          className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-bold text-[11px] text-left transition flex items-center justify-between border border-emerald-200"
                        >
                          <span>Taleplerimi & İlanlarımı Yönet</span>
                          <ChevronRight className="w-3.5 h-3.5 text-emerald-600" />
                        </button>
                        <button
                          onClick={() => setIsMarketListingOpen(true)}
                          className="p-2.5 rounded-xl bg-blue-50 text-blue-800 hover:bg-blue-100 font-bold text-[11px] text-left transition flex items-center justify-between border border-blue-200"
                        >
                          <span>Pazar İlanı Ver</span>
                          <ChevronRight className="w-3.5 h-3.5 text-blue-600" />
                        </button>
                      </div>
                    </div>
                  )}

                  {currentRole === 'esnaf' && (
                    <div className="space-y-2">
                      <button
                        onClick={() => setIsEsnafPaneliOpen(true)}
                        className="w-full p-3 rounded-2xl bg-gradient-to-r from-amber-950 via-neutral-900 to-amber-900 text-white font-extrabold text-[12px] text-left transition flex items-center justify-between shadow-sm border border-amber-500/40 hover:scale-[1.01] active:scale-98"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-amber-500 text-neutral-950 flex items-center justify-center font-black">
                            <Store className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-[12px] font-black text-white flex items-center gap-1.5">
                              <span>Mağaza & Vitrin Yönetim Paneli</span>
                              <span className="bg-amber-500 text-neutral-950 text-[8px] font-black px-1.5 py-0.2 rounded uppercase">
                                ESNAF
                              </span>
                            </div>
                            <div className="text-[10px] text-amber-200/90 font-normal">
                              Vitrin ürünleri, kampanyalar ve dükkan vitrini ekleyin
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-amber-400" />
                      </button>

                      <div className="grid grid-cols-1 gap-2">
                        <button
                          onClick={() => setIsEsnafPaneliOpen(true)}
                          className="p-2.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-[11px] text-left transition flex items-center justify-between"
                        >
                          <span>Vitrin Ürünü Ekle</span>
                          <ChevronRight className="w-3.5 h-3.5 text-rose-600" />
                        </button>
                      </div>
                    </div>
                  )}

                  {currentRole === 'usta' && (
                    <div className="space-y-2">
                      <button
                        onClick={() => setIsUstaPaneliOpen(true)}
                        className="w-full p-3 rounded-2xl bg-gradient-to-r from-blue-950 via-neutral-900 to-blue-900 text-white font-extrabold text-[12px] text-left transition flex items-center justify-between shadow-sm border border-blue-500/40 hover:scale-[1.01] active:scale-98"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black">
                            <Wrench className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-[12px] font-black text-white flex items-center gap-1.5">
                              <span>Usta Yönetim Paneli</span>
                              <span className="bg-blue-600 text-white text-[8px] font-black px-1.5 py-0.2 rounded uppercase">
                                USTA
                              </span>
                            </div>
                            <div className="text-[10px] text-blue-200/90 font-normal">
                              Verdiğim teklifler ({userProfile?.activities?.length || 'Çoklu'} Faaliyet) ve açık talepler
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-blue-400" />
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setIsUstaPaneliOpen(true)}
                          className="p-2.5 rounded-xl bg-blue-50 text-blue-800 hover:bg-blue-100 font-bold text-[11px] text-left transition flex items-center justify-between"
                        >
                          <span>Verdiğim Teklifler</span>
                          <ChevronRight className="w-3.5 h-3.5 text-blue-600" />
                        </button>
                        <button
                          onClick={() => setIsUstaPaneliOpen(true)}
                          className="p-2.5 rounded-xl bg-indigo-50 text-indigo-800 hover:bg-indigo-100 font-bold text-[11px] text-left transition flex items-center justify-between"
                        >
                          <span>Faaliyet Alanlarım</span>
                          <ChevronRight className="w-3.5 h-3.5 text-indigo-600" />
                        </button>
                      </div>
                    </div>
                  )}

                  {currentRole === 'editor' && (
                    <div className="space-y-2">
                      <button
                        onClick={() => setIsEditorPanelOpen(true)}
                        className="w-full p-3 rounded-2xl bg-gradient-to-r from-purple-950 via-neutral-900 to-purple-900 text-white font-extrabold text-[12px] text-left transition flex items-center justify-between shadow-sm border border-purple-500/40 hover:scale-[1.01] active:scale-98"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black">
                            <Shield className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-[12px] font-black text-white flex items-center gap-1.5">
                              <span>Editör Denetim & Onay Masası</span>
                              <span className="bg-purple-600 text-white text-[8px] font-black px-1.5 py-0.2 rounded uppercase">
                                YARDIMCI
                              </span>
                            </div>
                            <div className="text-[10px] text-purple-200/90 font-normal">
                              Yönetici tarafından atanan onaylama ve denetim görevleri
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-purple-400" />
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setIsEditorPanelOpen(true)}
                          className="p-2.5 rounded-xl bg-purple-50 text-purple-800 hover:bg-purple-100 font-bold text-[11px] text-left transition flex items-center justify-between"
                        >
                          <span>Bekleyen İlan & Esnaf</span>
                          <ChevronRight className="w-3.5 h-3.5 text-purple-600" />
                        </button>
                        <button
                          onClick={() => openCanliYayin()}
                          className="p-2.5 rounded-xl bg-red-50 text-red-800 hover:bg-red-100 font-bold text-[11px] text-left transition flex items-center justify-between"
                        >
                          <span>Canlı Yayın Ekranı</span>
                          <ChevronRight className="w-3.5 h-3.5 text-red-600" />
                        </button>
                      </div>
                    </div>
                  )}

                  {currentRole === 'yonetici' && (
                    <div className="space-y-2">
                      <button
                        onClick={() => setIsAdminOpen(true)}
                        className="w-full p-3 rounded-2xl bg-gradient-to-r from-neutral-950 to-rose-950 text-white hover:from-neutral-900 hover:to-rose-900 font-extrabold text-[12px] text-left transition flex items-center justify-between shadow-sm border border-rose-500/30"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-rose-600 text-white flex items-center justify-center font-black">
                            <Shield className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="text-[12px] font-black text-white flex items-center gap-1.5">
                              <span>Denetim, Yönetim & Editör Atama Paneli</span>
                              <span className="bg-rose-600 text-[8px] font-black px-1.5 py-0.2 rounded uppercase">
                                SÜPER ADMİN
                              </span>
                            </div>
                            <div className="text-[10px] text-neutral-300 font-normal">
                              İlan onayı, esnaf onayı, editör atama ve moderasyon
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-rose-400" />
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setIsAdminOpen(true)}
                          className="p-2.5 rounded-xl bg-rose-50 text-rose-800 hover:bg-rose-100 font-bold text-[11px] text-left transition flex items-center justify-between border border-rose-200"
                        >
                          <span>İlanları Onayla</span>
                          <ChevronRight className="w-3.5 h-3.5 text-rose-600" />
                        </button>
                        <button
                          onClick={() => setIsAdminOpen(true)}
                          className="p-2.5 rounded-xl bg-purple-50 text-purple-800 hover:bg-purple-100 font-bold text-[11px] text-left transition flex items-center justify-between border border-purple-200"
                        >
                          <span>Haber Gir / Sil</span>
                          <ChevronRight className="w-3.5 h-3.5 text-purple-600" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => setIsAdminOpen(true)}
                          className="p-2.5 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 font-bold text-[11px] text-left transition flex items-center justify-between border border-amber-200"
                        >
                          <span>Yorumları Denetle</span>
                          <ChevronRight className="w-3.5 h-3.5 text-amber-600" />
                        </button>
                        <button
                          onClick={() => setIsBusinessRegisterOpen(true)}
                          className="p-2.5 rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 font-bold text-[11px] text-left transition flex items-center justify-between"
                        >
                          <span>Esnaf Başvuruları</span>
                          <ChevronRight className="w-3.5 h-3.5 text-white/70" />
                        </button>
                      </div>
                    </div>
                  )}

                  {currentRole === 'muhtar' && (
                    <div className="space-y-2">
                      <button
                        onClick={() => {
                          setMuhtarlikInitialTab('basvurular');
                          setIsMuhtarlikOpen(true);
                        }}
                        className="w-full p-3.5 rounded-2xl bg-gradient-to-r from-red-950 via-neutral-900 to-rose-950 text-white font-extrabold text-[12px] text-left transition flex items-center justify-between shadow-sm border border-red-500/40 hover:scale-[1.01] active:scale-98"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-red-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
                            🏛️
                          </div>
                          <div>
                            <div className="text-[12px] font-black text-white flex items-center gap-1.5">
                              <span>Mahalle Muhtarlığı Resmi Yönetim Masası</span>
                              <span className="bg-red-600 text-white text-[8px] font-black px-1.5 py-0.2 rounded uppercase">
                                RESMİ YETKİLİ
                              </span>
                            </div>
                            <div className="text-[10px] text-red-200/90 font-normal">
                              Gelen mahalle sakinleri başvuruları, tebligatlar ve resmi duyuru masası
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {pendingMuhtarApplicationsCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black animate-pulse">
                              {pendingMuhtarApplicationsCount} Bekleyen
                            </span>
                          )}
                          <ChevronRight className="w-4 h-4 text-red-400" />
                        </div>
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => {
                            setMuhtarlikInitialTab('basvurular');
                            setIsMuhtarlikOpen(true);
                          }}
                          className="p-2.5 rounded-xl bg-red-50 text-red-800 hover:bg-red-100 font-bold text-[11px] text-left transition flex items-center justify-between border border-red-200"
                        >
                          <span>Gelen Başvuruları İncele</span>
                          <ChevronRight className="w-3.5 h-3.5 text-red-600" />
                        </button>
                        <button
                          onClick={() => {
                            setMuhtarlikInitialTab('talep');
                            setIsMuhtarlikOpen(true);
                          }}
                          className="p-2.5 rounded-xl bg-neutral-900 text-white hover:bg-neutral-800 font-bold text-[11px] text-left transition flex items-center justify-between"
                        >
                          <span>Resmi Bildirim Gir</span>
                          <ChevronRight className="w-3.5 h-3.5 text-white/70" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Menu & Cüzdan List */}
              <div className="bg-white rounded-3xl border border-neutral-200/90 divide-y divide-neutral-100 overflow-hidden shadow-xs">
                <div
                  onClick={() => setIsCreditOpen(true)}
                  className="p-3.5 flex items-center justify-between hover:bg-neutral-50 cursor-pointer transition"
                >
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span className="text-[13px] font-bold text-neutral-800">
                      Para Puan & Cüzdan
                    </span>
                  </div>
                  <span className="text-[12px] font-extrabold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg">
                    45.00 ₺
                  </span>
                </div>


                <div
                  onClick={() => setIsMarketListingOpen(true)}
                  className="p-3.5 flex items-center justify-between hover:bg-neutral-50 cursor-pointer transition"
                >
                  <div className="flex items-center gap-2.5">
                    <PlusCircle className="w-4 h-4 text-emerald-600" />
                    <span className="text-[13px] font-bold text-neutral-800">
                      Yeni İlan Ekle (Pazar / Vasıta / Emlak)
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </div>

                <div
                  onClick={() => setIsLiveSupportOpen(true)}
                  className="p-3.5 flex items-center justify-between hover:bg-neutral-50 cursor-pointer transition"
                >
                  <div className="flex items-center gap-2.5">
                    <HelpCircle className="w-4 h-4 text-blue-600" />
                    <span className="text-[13px] font-bold text-neutral-800">
                      Canlı Destek & WhatsApp Hattı
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </div>

                {/* Tekliflerim Menu Item */}
                <div
                  onClick={() => setProfileSubTab('tekliflerim')}
                  className="p-3.5 flex items-center justify-between hover:bg-neutral-50 cursor-pointer transition bg-amber-50/40"
                >
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <div>
                      <span className="text-[13px] font-bold text-neutral-800 block">
                        Teklif Taleplerim (Hizmetler)
                      </span>
                      <span className="text-[10px] text-amber-800 font-semibold block">
                        {userQuotes.filter((q) => q.status === 'teklif-geldi').length} yeni usta teklifi hazır
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10.5px] font-extrabold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-full">
                      {userQuotes.length} Talep
                    </span>
                    <ChevronRight className="w-4 h-4 text-amber-700" />
                  </div>
                </div>

                {/* Bildirim Merkezi Menu Item */}
                <div
                  onClick={() => setProfileSubTab('bildirimler')}
                  className="p-3.5 flex items-center justify-between hover:bg-neutral-50 cursor-pointer transition bg-rose-50/40"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="relative">
                      <Bell className="w-4 h-4 text-rose-600" />
                      {unreadNotificationCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-600 animate-pulse ring-2 ring-white" />
                      )}
                    </div>
                    <div>
                      <span className="text-[13px] font-bold text-neutral-800 block">
                        Bildirim Merkezi
                      </span>
                      <span className="text-[10px] text-rose-700 font-semibold block">
                        {unreadNotificationCount > 0
                          ? `${unreadNotificationCount} yeni okunmamış bildirim var`
                          : 'Tüm bildirimleriniz okundu'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {unreadNotificationCount > 0 ? (
                      <span className="text-[10.5px] font-extrabold text-white bg-rose-600 px-2 py-0.5 rounded-full animate-pulse shadow-xs">
                        {unreadNotificationCount} Yeni
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold text-neutral-500 bg-neutral-100 px-2 py-0.5 rounded-full">
                        {userNotifications.length}
                      </span>
                    )}
                    <ChevronRight className="w-4 h-4 text-rose-700" />
                  </div>
                </div>

                {/* Account Switcher Button */}
                <div
                  onClick={() => setIsLoginOpen(true)}
                  className="p-3.5 flex items-center justify-between hover:bg-neutral-50 cursor-pointer transition text-neutral-700"
                >
                  <div className="flex items-center gap-2.5">
                    <LogIn className="w-4 h-4 text-neutral-600" />
                    <span className="text-[13px] font-bold">
                      Farklı Hesapla Giriş Yap (Google / Telefon)
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </div>
              </div>
                </>
              )}
            </div>
          )}
        </main>
        {/* Floating Docked Bottom Navigation */}
        <BottomNav
          currentTab={currentTab}
          onTabChange={(tab) => {
            if (tab === 'mp-hub') {
              // Ortadaki "+" yalnız Hızlı İşlemler çekmecesini açar; Anasayfa kendi düğmesinden gelir
              setIsQuickActionOpen(true);
            } else {
              // Alt menüden Esnaf'a basınca her zaman "Tüm Çarşı" açılır
              if (tab === 'yemek') setEsnafSectionDefaultMode('all');
              setCurrentTab(tab);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
        />

        {/* --- ALL MODALS INTEGRATED FROM MUTLULAR-HABER-GUNCEL ZIP --- */}
        <SearchModal
          isOpen={isSearchOpen}
          initialQuery={searchInitialQuery}
          classifieds={classifiedList}
          jobs={jobList}
          onClose={() => {
            setIsSearchOpen(false);
            setSearchInitialQuery('');
          }}
          onSelectResult={(type, item) => {
            if (type === 'restaurant') setSelectedRestaurant(item);
            else if (type === 'classified') setSelectedAd(item);
            else if (type === 'job') handleApplyJob(item);
            else if (type === 'service') handleSelectService(item);
          }}
        />

        <DeleteAccountModal
          isOpen={isDeleteAccountOpen}
          onClose={() => setIsDeleteAccountOpen(false)}
          onDeleted={handleAccountDeleted}
        />

        <LoginModal
          isOpen={isLoginOpen}
          notice={loginNotice}
          initialRole={loginInitialRole}
          onClose={() => {
            setIsLoginOpen(false);
            setLoginNotice(null);
            setLoginInitialRole(undefined);
          }}
          onSuccessLogin={handleSuccessLogin}
          onNotifyAdminMerchant={(m) => {
            const notif: UserNotification = {
              id: `notif-merch-${Date.now()}`,
              type: 'sistem',
              title: `Esnaf Başvurusu Alındı: ${m.businessName}`,
              message: `${m.businessName} işletmeniz için esnaf kayıt talebiniz yönetim onayına gönderildi.`,
              date: 'Az önce',
              read: false,
              badgeText: 'Esnaf Kaydı',
              sender: 'Yönetim Onay Masası',
            };
            addPersonalNotif(notif);
          }}
        />

        <BusinessRegisterModal
          isOpen={isBusinessRegisterOpen}
          onClose={() => setIsBusinessRegisterOpen(false)}
          userProfile={userProfile}
          onRegisterBusiness={handleRegisterBusiness}
          onOpenEsnafPaneli={() => setIsEsnafPaneliOpen(true)}
          onNavigateToVitrin={() => setCurrentTab('yemek')}
          onOpenStorePreview={(storeName, mode) => {
            const found = restaurantsList.find(
              (r) => r.name.toLowerCase() === storeName.toLowerCase()
            );
            if (found) {
              setSelectedRestaurant(found);
              setSelectedTableForModal(1);
              setSelectedModeForStoreModal(mode);
            } else {
              setCurrentTab('yemek');
            }
          }}
        />

        <LiveSupportModal
          isOpen={isLiveSupportOpen}
          onClose={() => setIsLiveSupportOpen(false)}
        />

        <SideDrawer
          isOpen={isMenuOpen}
          onClose={() => setIsMenuOpen(false)}
          onGoHome={() => {
            setCurrentTab('anasayfa');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          currentTab={currentTab}
          onOpenLogin={() => setIsLoginOpen(true)}
          onOpenPharmacy={() => setIsPharmacyOpen(true)}
          onOpenPrayers={() => setIsPrayersOpen(true)}
          onOpenCampus={() => openCanliYayin()}
          onOpenCoupons={() => setIsCampaignOpen(true)}
          onOpenBus={() => setIsBusOpen(true)}
          onOpenEmergency={() => setIsEmergencyOpen(true)}
          onOpenNewsTip={() => setIsNewsTipOpen(true)}
          onOpenDavet={() => setIsDavetOpen(true)}
          onOpenKursu={() => setIsKursuOpen(true)}
          onOpenLostFound={() => setIsLostFoundOpen(true)}
          onOpenLiveStream={() => openCanliYayin()}
          onOpenCredit={() => setIsCreditOpen(true)}
          onOpenQuoteWizard={() => setIsQuoteWizardOpen(true)}
          onOpenMarketListing={() => setIsMarketListingOpen(true)}
          onOpenBusinessRegister={() => setIsBusinessRegisterOpen(true)}
          onOpenVefat={() => setIsVefatOpen(true)}
          onOpenBelediye={handleOpenBelediye}
          onOpenSaglikOcagi={() => setIsSaglikOcagiOpen(true)}
          onOpenMuhtarlik={() => setIsMuhtarlikOpen(true)}
          onOpenJobs={() => setIsJobsModalOpen(true)}
          onOpenAlimSatim={() => setCurrentTab('alim-satim')}
          onOpenAdmin={() => setIsAdminOpen(true)}
          onOpenProfile={() => setCurrentTab('profil')}
          isLoggedIn={isLoggedIn}
          userName={userProfile?.name}
          userProfile={userProfile}
          unreadNotificationCount={unreadNotificationCount}
        />

        <PharmacyModal
          isOpen={isPharmacyOpen}
          onClose={() => setIsPharmacyOpen(false)}
          onOpenSaglikOcagi={() => {
            setIsPharmacyOpen(false);
            setIsSaglikOcagiOpen(true);
          }}
        />

        {/* Osmangazi & Mutlular Aile Sağlığı Merkezleri (Sağlık Ocakları) Modalı */}
        <SaglikOcagiModal
          isOpen={isSaglikOcagiOpen}
          onClose={() => setIsSaglikOcagiOpen(false)}
          onOpenPharmacy={() => {
            setIsSaglikOcagiOpen(false);
            setIsPharmacyOpen(true);
          }}
        />

        {/* Mehmet Akif Mahalle Muhtarlığı İletişim & Hizmet Modalı */}
        <MuhtarlikModal
          onRequireLogin={requireLogin}
          isOpen={isMuhtarlikOpen}
          onClose={() => setIsMuhtarlikOpen(false)}
          onOpenSaglikOcagi={() => {
            setIsMuhtarlikOpen(false);
            setIsSaglikOcagiOpen(true);
          }}
          userProfile={userProfile}
          initialTab={muhtarlikInitialTab}
          applications={muhtarlikApplications}
          onNewApplication={handleNewMuhtarlikApplication}
          onUpdateApplicationStatus={handleUpdateMuhtarlikApplicationStatus}
        />

        <KesintiUyariModal onDetay={() => setIsKesintilerOpen(true)} yonetici={isAdminRole} />

        {/* BUSKİ & UEDAŞ Canlı Su ve Elektrik Kesintileri Modalı */}
        <KesintilerModal
          isOpen={isKesintilerOpen}
          onClose={() => setIsKesintilerOpen(false)}
          initialTab={kesintiInitialTab}
        />

        <PrayerTimesModal
          isOpen={isPrayersOpen}
          onClose={() => setIsPrayersOpen(false)}
        />

        <StoreDetailModal
          business={selectedRestaurant}
          initialTableNo={selectedTableForModal}
          initialMode={selectedModeForStoreModal}
          onClose={() => {
            setSelectedRestaurant(null);
            setSelectedTableForModal(1);
          }}
        />

        <QrMenuScannerModal
          isOpen={isQrScannerOpen}
          onClose={() => setIsQrScannerOpen(false)}
          restaurants={restaurantsList}
          onSelectRestaurantAndTable={(restaurant, tableNo) => {
            setSelectedRestaurant(restaurant);
            setSelectedTableForModal(tableNo);
            setSelectedModeForStoreModal('qr_menu');
          }}
        />

        <ClassifiedDetailModal
          ad={selectedAd}
          onClose={() => setSelectedAd(null)}
        />

        <SecimModal isOpen={isSecimOpen} onClose={() => setIsSecimOpen(false)} veri={secim} />
        <CanliYayinModal
          isOpen={isCanliOpen}
          onClose={() => {
            canliDeepRef.current = false;
            setIsCanliOpen(false);
          }}
          durum={canli}
          yukleniyor={!canliHazir}
          kullanici={isLoggedIn && myUid ? { uid: myUid, name: userProfile?.name || 'Misafir' } : null}
          onGirisGerek={() => requireLogin('Yorum yazmak için giriş yapmalısınız.')}
          yonetici={userProfile?.role === 'yonetici' || userProfile?.role === 'editor'}
        />

        <PollsModal
          isOpen={isPollsOpen}
          onClose={() => setIsPollsOpen(false)}
          polls={polls}
          myVotes={myVotes}
          onVote={handleVotePoll}
          focusPollId={focusPollId}
        />

        <NewsTipModal
          isOpen={isNewsTipOpen}
          onClose={() => setIsNewsTipOpen(false)}
          onSubmitTip={handleSubmitNewsTip}
        />

        <DavetModal
          isOpen={isDavetOpen}
          onClose={() => setIsDavetOpen(false)}
        />

        <KursuModal
          isOpen={isKursuOpen}
          onClose={() => setIsKursuOpen(false)}
        />

        <LostFoundModal
          isOpen={isLostFoundOpen}
          onClose={() => setIsLostFoundOpen(false)}
        />

        <CampaignModal
          isOpen={isCampaignOpen}
          onClose={() => setIsCampaignOpen(false)}
        />

        <EmergencyModal
          isOpen={isEmergencyOpen}
          onClose={() => setIsEmergencyOpen(false)}
        />

        <CreditModal
          isOpen={isCreditOpen}
          onClose={() => setIsCreditOpen(false)}
        />

        <QuoteWizardModal
          isOpen={isQuoteWizardOpen}
          onClose={() => {
            setIsQuoteWizardOpen(false);
            setQuotePrefill(null);
          }}
          availableCategories={activeFieldNames}
          prefillCategory={quotePrefill?.category}
          prefillSubCategory={quotePrefill?.subCategory}
          onRequestCreated={handleNewQuoteCreated}
        />

        <HomeUlasimModal
          isOpen={isBusOpen}
          onClose={() => setIsBusOpen(false)}
        />

        <MarketListingModal
          isOpen={isMarketListingOpen}
          onClose={() => setIsMarketListingOpen(false)}
          onSuccessAdd={handleAddNewAd}
        />

        <NewsDetailView
          news={selectedNews}
          onClose={() => setSelectedNews(null)}
          yonetici={isAdminRole}
          girisYapti={isLoggedIn}
          onGirisGerek={() => {
            setSelectedNews(null);
            setIsLoginOpen(true);
          }}
        />

        <VefatModal
          onRequireLogin={requireLogin}
          isOpen={isVefatOpen}
          onClose={() => setIsVefatOpen(false)}
          obituaries={obituaryList}
          onAddNewObituary={handleAddNewObituary}
          onApproveObituary={handleApproveObituary}
          onRejectObituary={handleRejectObituary}
          onDeleteObituary={handleDeleteObituary}
          userProfile={userProfile}
          isLoggedIn={isLoggedIn}
          onOpenLogin={() => setIsLoginOpen(true)}
          initialTab={vefatModalInitialTab}
        />

        {/* Bursa Osmangazi Belediyesi E-Belediye & Online İşlemler Modalı */}
        <EBelediyeModal
          onRequireLogin={requireLogin}
          isOpen={isEBelediyeOpen}
          onClose={() => setIsEBelediyeOpen(false)}
          userProfile={userProfile}
          onAddNotification={(notif) => addPersonalNotif(notif)}
        />

        <QuickActionSheet
          isOpen={isQuickActionOpen}
          onClose={() => setIsQuickActionOpen(false)}
          onGoHome={() => {
            setIsQuickActionOpen(false);
            setCurrentTab('anasayfa');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenEmergency={() => setIsEmergencyOpen(true)}
          onOpenQuoteWizard={() => setIsQuoteWizardOpen(true)}
          onOpenMarketListing={() => setIsMarketListingOpen(true)}
          onOpenNewsTip={() => setIsNewsTipOpen(true)}
          onOpenPharmacy={() => setIsPharmacyOpen(true)}
          onOpenBus={() => setIsBusOpen(true)}
          onOpenDavet={() => setIsDavetOpen(true)}
          onOpenKursu={() => setIsKursuOpen(true)}
          onOpenBusinessRegister={() => setIsBusinessRegisterOpen(true)}
          onOpenCredit={() => setIsCreditOpen(true)}
          onOpenLiveStream={() => openCanliYayin()}
          onOpenCoupons={() => setIsCampaignOpen(true)}
          onOpenAdmin={() => setIsAdminOpen(true)}
          onOpenVefat={(tab) => {
            setVefatModalInitialTab(tab || 'vitrin');
            setIsVefatOpen(true);
          }}
          onOpenBelediye={handleOpenBelediye}
          onOpenSaglikOcagi={() => setIsSaglikOcagiOpen(true)}
          onOpenKesintiler={() => setIsKesintilerOpen(true)}
          onOpenQrMenu={() => {
            setIsQuickActionOpen(false);
            setEsnafSectionDefaultMode('qr_menu');
            setCurrentTab('yemek');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenMagazalar={() => {
            setIsQuickActionOpen(false);
            setEsnafSectionDefaultMode('magaza_vitrini');
            setCurrentTab('yemek');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenQrScanner={() => {
            setIsQuickActionOpen(false);
            setIsQrScannerOpen(true);
          }}
          userProfile={userProfile}
        />

        {/* Yönetici Denetim & Yönetim Paneli Modalı */}
        <AdminPanelModal
          isOpen={isAdminOpen}
          onClose={() => setIsAdminOpen(false)}
          classifiedList={classifiedList}
          newsList={newsList}
          heroBanners={heroBanners}
          kesintiOnay={kesintiOnay}
          onApproveKesinti={handleApproveKesinti}
          onRejectKesinti={handleRejectKesinti}
          onScanKesinti={handleScanKesinti}
          pendingAds={pendingClassifieds}
          onRejectAd={handleAdminRejectAd}
          onAddHeroBanner={(b) => setHeroBanners((prev) => [b, ...prev])}
          onDeleteHeroBanner={(id) => setHeroBanners((prev) => prev.filter((x) => x.id !== id))}
          obituaryList={obituaryList}
          onApproveAd={handleAdminApproveAd}
          onDeleteAd={handleAdminDeleteAd}
          onUpdateAd={handleAdminUpdateAd}
          onAddNewNews={handleAdminAddNewNews}
          newsTips={newsTipList}
          polls={polls}
          secim={secim}
          canliAyar={canliAyar}
          canliDurum={canli}
          canliOtomatik={canliOtomatik}
          onCanliYenile={canliYenile}
          onApproveNewsTip={handleApproveNewsTip}
          onRejectNewsTip={handleRejectNewsTip}
          onUpdateNews={handleAdminUpdateNews}
          onDeleteNews={handleAdminDeleteNews}
          onBroadcastNotification={(notif) => {
            // Worker hem uygulama içi duyuruyu (Bildirim Merkezi) hem raporu oluşturur hem de tüm cihazlara push gönderir
            handleBroadcastPush(notif.title, notif.message, notif.actionTab || 'profil', notif.relatedId, notif.subTab, {
              notifType: notif.type,
              badgeText: notif.badgeText,
              sender: notif.sender,
              dedupId: notif.id.startsWith('haber-') ? notif.id : undefined,
              urgent: notif.badgeText === 'SON DAKİKA',
            });
          }}
          onApproveObituary={handleApproveObituary}
          onRejectObituary={handleRejectObituary}
          onDeleteObituary={handleDeleteObituary}
          merchantsList={merchantsList}
          onApproveMerchant={handleApproveMerchant}
          onRejectMerchant={handleRejectMerchant}
        />

        {/* Esnaf Mağaza & Vitrin Yönetim Paneli */}
        <EsnafPaneliModal
          isOpen={isEsnafPaneliOpen}
          onClose={() => setIsEsnafPaneliOpen(false)}
          userProfile={userProfile}
          ownStore={ownStore}
          onSyncStoreCampaigns={handleSyncStoreCampaigns}
          onOpenStorePreview={(storeData) => {
            setSelectedRestaurant(storeData);
            setSelectedTableForModal(1);
            setSelectedModeForStoreModal(storeData.businessMode || 'qr_menu');
          }}
          onSyncStoreProducts={handleSyncStoreProducts}
          onUpdateStoreDetails={handleUpdateStoreDetails}
          onOpenJobs={() => setIsJobsModalOpen(true)}
        />

        {/* Usta Yönetim Paneli (Verdiğim Teklifler & Hizmet Havuzu) */}
        <UstaPaneliModal
          isOpen={isUstaPaneliOpen}
          onClose={() => setIsUstaPaneliOpen(false)}
          userProfile={userProfile}
          quoteRequests={quotesAll}
          onUpdateActivities={handleUpdateUstaActivities}
          onOpenJobs={() => setIsJobsModalOpen(true)}
          onUstaSubmitOffer={handleUstaSubmitOffer}
        />

        {/* Editör Denetim & Onay Masası (Yönetici Atamalı Yardımcı) */}
        <EditorPanelModal
          isOpen={isEditorPanelOpen}
          onClose={() => setIsEditorPanelOpen(false)}
          userProfile={userProfile}
          classifiedList={classifiedList}
          pendingAds={pendingClassifieds}
          onRejectAd={handleAdminRejectAd}
          onBroadcastPush={handleBroadcastPush}
          newsList={newsList}
          obituaryList={obituaryList}
          merchantsList={merchantsList}
          onApproveAd={handleAdminApproveAd}
          onDeleteAd={handleAdminDeleteAd}
          onApproveObituary={handleApproveObituary}
          onRejectObituary={handleRejectObituary}
          onDeleteObituary={handleDeleteObituary}
          onApproveMerchant={(merchant) => handleApproveMerchant(typeof merchant === 'string' ? merchant : merchant.id)}
          onRejectMerchant={handleRejectMerchant}
        />

        {/* İş Dünyası & Eleman İlanları Modalı */}
        <JobsModal
          onRequireLogin={requireLogin}
          isOpen={isJobsModalOpen}
          onClose={() => setIsJobsModalOpen(false)}
          jobs={jobsForUi}
          onAddNewJob={handleAddNewJob}
          onApplyJob={handleApplyJobToSystem}
          userProfile={userProfile}
        />

        {/* Mahalle Sakini Kişisel Yönetim Masası Modalı (Tam Ekran) */}
        <MahalleSakiniPaneliModal
          isOpen={isMahalleSakiniPaneliOpen}
          initialTab={residentInitialTab}
          onClose={() => { setIsMahalleSakiniPaneliOpen(false); setResidentInitialTab(undefined); }}
          userProfile={userProfile}
          userQuotes={userQuotes}
          classifiedList={panelClassifieds}
          muhtarApplications={muhtarlikApplications}
          onOpenQuoteWizard={() => setIsQuoteWizardOpen(true)}
          onOpenMarketListing={() => setIsMarketListingOpen(true)}
          onOpenMuhtarRequest={() => {
            setMuhtarlikInitialTab('talep');
            setIsMuhtarlikOpen(true);
          }}
          onOpenKursu={() => setIsKursuOpen(true)}
          onOpenPharmacy={() => setIsPharmacyOpen(true)}
          onOpenKesintiler={() => setIsKesintilerOpen(true)}
          onOpenBelediye={handleOpenBelediye}
        />

        <GenericInfoModal
          isOpen={genericModalData.isOpen}
          onClose={() =>
            setGenericModalData((prev) => ({ ...prev, isOpen: false }))
          }
          title={genericModalData.title}
          subtitle={genericModalData.subtitle}
          content={genericModalData.content}
        />
      </div>
    </div>
  );
}
