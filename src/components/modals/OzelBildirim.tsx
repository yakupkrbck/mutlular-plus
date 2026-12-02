import React, { useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, query } from 'firebase/firestore';
import { Search, X, Send, Loader2, BellRing } from 'lucide-react';
import { db } from '../../firebase';
import { sendUserPush, type UserPushRow } from '../../services/pushService';
import type { NewsItem } from '../../types';

interface Kisi {
  uid: string;
  ad: string;
  rol: string;
  telefon: string;
  eposta: string;
}

const ROL_AD: Record<string, string> = {
  'mahalle-sakini': 'Mahalle sakini',
  esnaf: 'Esnaf',
  usta: 'Usta',
  editor: 'Editör',
  yonetici: 'Yönetici',
  muhtar: 'Muhtar',
};

interface Hedef {
  id: string;
  ad: string;
  actionTab: string;
  subTab?: string;
}

// Bildirime dokununca açılacak yerler (uygulamadaki yönlendirmeyle birebir uyumlu)
const HEDEFLER: Hedef[] = [
  { id: 'bildirimler', ad: 'Bildirimlerim (varsayılan)', actionTab: 'bildirimler' },
  { id: 'anasayfa', ad: 'Ana sayfa', actionTab: 'anasayfa' },
  { id: 'haber', ad: 'Haberler sekmesi', actionTab: 'haber' },
  { id: 'haber_detay', ad: 'Belirli bir haber', actionTab: 'haber' },
  { id: 'kesinti', ad: 'Elektrik / su kesintileri', actionTab: 'kesinti', subTab: 'tumu' },
  { id: 'vefat', ad: 'Vefat ve taziye ilanları', actionTab: 'vefat' },
  { id: 'anket', ad: 'Mahalle anketleri', actionTab: 'anket' },
  { id: 'alim-satim', ad: 'Alım-satım ilanları', actionTab: 'alim-satim' },
  { id: 'hizmet', ad: 'Hizmet (usta)', actionTab: 'hizmet' },
  { id: 'esnaf', ad: 'Esnaf', actionTab: 'esnaf' },
  { id: 'profil', ad: 'Profilim', actionTab: 'profil' },
];

const s = (v: unknown) => (typeof v === 'string' ? v : '');
const girdi =
  'w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-[13px] text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-amber-500';

export const OzelBildirim: React.FC<{ newsList: NewsItem[] }> = ({ newsList }) => {
  const [liste, setListe] = useState<Kisi[]>([]);
  const [durum, setDurum] = useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');
  const [ara, setAra] = useState('');
  const [secili, setSecili] = useState<Kisi[]>([]);
  const [baslik, setBaslik] = useState('');
  const [mesaj, setMesaj] = useState('');
  const [hedefId, setHedefId] = useState('bildirimler');
  const [haberId, setHaberId] = useState('');
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [sonuc, setSonuc] = useState<UserPushRow[] | null>(null);
  const [hata, setHata] = useState('');

  useEffect(() => {
    const unsub = onSnapshot(
      query(collection(db, 'plus_users'), limit(1000)),
      (snap) => {
        setListe(
          snap.docs.map((d) => {
            const x = d.data() as Record<string, any>;
            return { uid: d.id, ad: s(x.name), rol: s(x.role) || 'mahalle-sakini', telefon: s(x.phone), eposta: s(x.email) };
          })
        );
        setDurum('hazir');
      },
      () => setDurum('hata')
    );
    return () => unsub();
  }, []);

  const adi = (k: Kisi) => k.ad || k.eposta || k.telefon || k.uid.slice(0, 8);

  const bulunan = useMemo(() => {
    const q = ara.trim().toLocaleLowerCase('tr-TR');
    if (q.length < 2) return [];
    return liste
      .filter((k) => !secili.some((x) => x.uid === k.uid))
      .filter((k) => [k.ad, k.telefon, k.eposta].join(' ').toLocaleLowerCase('tr-TR').includes(q))
      .slice(0, 8);
  }, [ara, liste, secili]);

  const hedef = HEDEFLER.find((h) => h.id === hedefId) || HEDEFLER[0];
  const haberSecimiGerek = hedef.id === 'haber_detay';
  const eksik = !secili.length ? 'Kullanıcı seçin' : !baslik.trim() ? 'Başlık yazın' : !mesaj.trim() ? 'Mesaj yazın' : haberSecimiGerek && !haberId ? 'Haber seçin' : '';

  const gonder = async () => {
    if (eksik || gonderiliyor) return;
    if (!window.confirm(`${secili.length} kullanıcıya özel bildirim gönderilsin mi?`)) return;
    setGonderiliyor(true);
    setHata('');
    setSonuc(null);
    const r = await sendUserPush(
      secili.map((k) => k.uid),
      baslik.trim(),
      mesaj.trim(),
      hedef.actionTab,
      haberSecimiGerek ? haberId : undefined,
      hedef.subTab
    );
    setGonderiliyor(false);
    if (!r.ok) return setHata(r.error || 'Gönderilemedi.');
    setSonuc(r.sonuc || []);
    if ((r.sonuc || []).every((x) => x.ok)) {
      setBaslik('');
      setMesaj('');
      setSecili([]);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
          <BellRing className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-[13px] font-black text-white">Kullanıcıya Özel Bildirim</h3>
          <p className="text-[10.5px] text-neutral-400">Seçtiğiniz kişilere bildirim gider ve onların bildirim merkezine de düşer.</p>
        </div>
      </div>

      {/* 1. Kullanıcı seç */}
      <div className="space-y-2">
        <div className="text-[11px] font-black text-amber-400 uppercase tracking-wider">1. Kime?</div>
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={ara}
            onChange={(e) => setAra(e.target.value)}
            placeholder={durum === 'yukleniyor' ? 'Kullanıcılar yükleniyor…' : 'Ad, telefon veya e-posta ile ara (en az 2 harf)'}
            className={`${girdi} pl-9`}
          />
        </div>
        {durum === 'hata' && <p className="text-[11px] text-rose-300">Kullanıcı listesi okunamadı (yetki veya bağlantı).</p>}
        {bulunan.length > 0 && (
          <div className="rounded-xl border border-neutral-700 divide-y divide-neutral-800 overflow-hidden">
            {bulunan.map((k) => (
              <button
                key={k.uid}
                type="button"
                onClick={() => {
                  if (secili.length >= 20) return window.alert('En fazla 20 kişiye aynı anda gönderilebilir.');
                  setSecili((p) => [...p, k]);
                  setAra('');
                }}
                className="w-full text-left px-3 py-2 bg-neutral-900 hover:bg-neutral-800"
              >
                <div className="text-[12.5px] font-bold text-white">{adi(k)}</div>
                <div className="text-[10.5px] text-neutral-400">
                  {ROL_AD[k.rol] || k.rol}
                  {k.telefon ? ` · ${k.telefon}` : ''}
                  {k.eposta ? ` · ${k.eposta}` : ''}
                </div>
              </button>
            ))}
          </div>
        )}
        {ara.trim().length >= 2 && durum === 'hazir' && bulunan.length === 0 && <p className="text-[11px] text-neutral-500">Eşleşen kullanıcı yok.</p>}
        {secili.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {secili.map((k) => (
              <span key={k.uid} className="flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full bg-amber-500/15 border border-amber-500/50 text-amber-200 text-[11px] font-bold">
                {adi(k)}
                <button type="button" aria-label="Çıkar" onClick={() => setSecili((p) => p.filter((x) => x.uid !== k.uid))}>
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* 2. Mesaj */}
      <div className="space-y-2">
        <div className="text-[11px] font-black text-amber-400 uppercase tracking-wider">2. Mesaj</div>
        <input value={baslik} maxLength={100} onChange={(e) => setBaslik(e.target.value)} placeholder="Başlık" className={girdi} />
        <textarea value={mesaj} maxLength={300} rows={3} onChange={(e) => setMesaj(e.target.value)} placeholder="Mesaj" className={`${girdi} resize-none`} />
        <div className="text-right text-[10px] text-neutral-500">{mesaj.length}/300</div>
      </div>

      {/* 3. Yönlendirme */}
      <div className="space-y-2">
        <div className="text-[11px] font-black text-amber-400 uppercase tracking-wider">3. Dokununca nereye gitsin?</div>
        <select value={hedefId} onChange={(e) => setHedefId(e.target.value)} className={girdi}>
          {HEDEFLER.map((h) => (
            <option key={h.id} value={h.id}>
              {h.ad}
            </option>
          ))}
        </select>
        {haberSecimiGerek && (
          <select value={haberId} onChange={(e) => setHaberId(e.target.value)} className={girdi}>
            <option value="">Haber seçin…</option>
            {newsList.slice(0, 50).map((n) => (
              <option key={n.id} value={n.id}>
                {n.title}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Önizleme */}
      {(baslik || mesaj) && (
        <div className="rounded-2xl bg-neutral-100 text-neutral-900 p-3">
          <div className="text-[10px] font-bold text-neutral-500 mb-0.5">Mutlular Haber · şimdi</div>
          <div className="text-[13px] font-black leading-snug">{baslik || 'Başlık'}</div>
          <div className="text-[12px] leading-snug text-neutral-700">{mesaj || 'Mesaj'}</div>
        </div>
      )}

      <button
        type="button"
        onClick={gonder}
        disabled={!!eksik || gonderiliyor}
        className="w-full bg-gradient-to-r from-amber-600 to-rose-600 disabled:opacity-50 text-white font-black text-sm py-3 rounded-xl flex items-center justify-center gap-2"
      >
        {gonderiliyor ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        {gonderiliyor ? 'Gönderiliyor…' : eksik || `${secili.length} kişiye gönder`}
      </button>

      {hata && <p className="text-[12px] text-rose-300 font-semibold">{hata}</p>}
      {sonuc && (
        <div className="rounded-xl border border-neutral-700 divide-y divide-neutral-800 overflow-hidden">
          {sonuc.map((x) => {
            const k = liste.find((y) => y.uid === x.uid);
            return (
              <div key={x.uid} className="px-3 py-2 bg-neutral-900 text-[12px]">
                <div className="font-bold text-white">{k ? adi(k) : x.uid}</div>
                {x.ok ? (
                  <div className={x.cihaz > 0 ? 'text-emerald-300' : 'text-amber-300'}>
                    {x.cihaz > 0
                      ? `Gönderildi · ${x.cihaz} kayıtlı cihaz`
                      : 'Bildirim merkezine yazıldı, ama kayıtlı cihazı yok (telefon bildirimi gitmez)'}
                  </div>
                ) : (
                  <div className="text-rose-300">Gönderilemedi: {x.hata || 'bilinmeyen hata'}</div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
