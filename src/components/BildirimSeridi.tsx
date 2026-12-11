import React, { useEffect, useState } from 'react';
import { Bell, X, Copy } from 'lucide-react';
import { askNotificationPermission, getNotificationState, type NotifState } from '../services/pushService';
import { izinDurumunuKaydet } from '../services/izinKayit';
import { ortamTespit } from '../utils/ortam';

const KAPALI_KEY = 'mp_bildirim_serit_kapali';

interface Props {
  /** Eski çağrılarla uyum için; artık kullanılmıyor (üyelik gerekmez) */
  girisYapti?: boolean;
  onGirisGerek?: () => void;
  className?: string;
}

/**
 * "Bildirimleri aç" şeridi. Sistem izin penceresini yalnız kullanıcı DOKUNUNCA açar (Safari, Firefox ve bazı Chrome
 * ayarlarında dokunuş olmadan pencere hiç çıkmaz). Bildirimi desteklemeyen ortamlarda (uygulama içi tarayıcılar,
 * ana ekrana eklenmemiş iPhone) ne yapılacağını anlatır.
 */
export const BildirimSeridi: React.FC<Props> = ({ className = '' }) => {
  const [durum, setDurum] = useState<NotifState | null>(null);
  const [kapali, setKapali] = useState(() => {
    try {
      return sessionStorage.getItem(KAPALI_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [busy, setBusy] = useState(false);
  const [sonuc, setSonuc] = useState<'ok' | 'ayar' | 'kopyalandi' | ''>('');
  const ortam = ortamTespit();

  useEffect(() => {
    let alive = true;
    getNotificationState().then((s) => alive && setDurum(s)).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  if (kapali || durum === null) return null;
  if (durum === 'granted' && sonuc !== 'ok') return null;

  const iab = ortam === 'iab';
  const iphoneAnaEkran = ortam === 'ios' && durum === 'unsupported';
  // Desteklenmeyen ve açıklayacak bir şeyimiz olmayan ortam: şerit gösterilmez
  if (!iab && durum === 'unsupported' && !iphoneAnaEkran) return null;

  const kapat = () => {
    setKapali(true);
    try {
      sessionStorage.setItem(KAPALI_KEY, '1');
    } catch {}
  };

  const ac = async () => {
    if (durum === 'denied') return setSonuc('ayar');
    setBusy(true);
    try {
      const r = await askNotificationPermission();
      setDurum(await getNotificationState());
      await izinDurumunuKaydet();
      if (r.ok) {
        setSonuc('ok');
        setTimeout(kapat, 2500);
      } else if (r.reason === 'denied') setSonuc('ayar');
    } catch {}
    setBusy(false);
  };

  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setSonuc('kopyalandi');
    } catch {
      window.prompt('Bağlantıyı kopyalayın:', window.location.href);
    }
  };

  let govde: React.ReactNode;
  if (sonuc === 'ok') {
    govde = <div className="text-[13px] font-black text-emerald-700">Bildirimler açıldı. Teşekkürler!</div>;
  } else if (sonuc === 'ayar') {
    govde = (
      <div className="text-[12px] font-semibold text-rose-600 leading-snug">
        Bildirim izni kapalı. Tarayıcıda adres çubuğundaki kilit simgesi, uygulamada ise telefon Ayarlar &gt; Uygulamalar &gt; Mutlular Haber &gt; Bildirimler yolundan açabilirsiniz.
      </div>
    );
  } else if (iab) {
    govde = (
      <>
        <div className="text-[13px] font-black text-neutral-900 leading-snug">Bildirim almak için sayfayı tarayıcıda açın</div>
        <div className="text-[11.5px] text-neutral-600 mt-0.5 leading-snug">
          Instagram, WhatsApp veya Facebook içindeki tarayıcı bildirimi desteklemiyor. Bağlantıyı kopyalayıp Chrome veya Safari'de açın.
        </div>
        <button type="button" onClick={kopyala} className="mt-2 flex items-center gap-1.5 bg-neutral-900 text-white text-[12px] font-black rounded-lg px-3.5 py-2">
          <Copy className="w-3.5 h-3.5" /> {sonuc === 'kopyalandi' ? 'Kopyalandı' : 'Bağlantıyı kopyala'}
        </button>
      </>
    );
  } else if (iphoneAnaEkran) {
    govde = (
      <>
        <div className="text-[13px] font-black text-neutral-900 leading-snug">iPhone'da bildirim için ana ekrana ekleyin</div>
        <div className="text-[11.5px] text-neutral-600 mt-0.5 leading-snug">
          Safari'de Paylaş simgesine dokunup "Ana Ekrana Ekle"yi seçin, sonra ana ekrandaki simgeden açıp bildirimleri etkinleştirin.
        </div>
      </>
    );
  } else {
    govde = (
      <>
        <div className="text-[13px] font-black text-neutral-900 leading-snug">Kesinti, vefat ve son dakika haberlerini kaçırma</div>
        <div className="text-[11.5px] text-neutral-600 mt-0.5">Üye olmana gerek yok. Bildirimleri aç, mahalleden haberler anında telefonuna gelsin.</div>
        <button type="button" onClick={ac} disabled={busy} className="mt-2 bg-neutral-900 disabled:opacity-60 text-white text-[12px] font-black rounded-lg px-3.5 py-2">
          {busy ? 'İşleniyor…' : 'Bildirimleri aç'}
        </button>
      </>
    );
  }

  return (
    <div className={`rounded-2xl border border-amber-200 bg-amber-50 p-3 ${className}`}>
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
          <Bell className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">{govde}</div>
        <button type="button" onClick={kapat} aria-label="Kapat" className="text-neutral-400 p-1 -m-1">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
