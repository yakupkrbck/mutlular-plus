import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Plus, Trash2, ArrowUp, ArrowDown, Loader2 } from 'lucide-react';
import { blokAyir, blokBirlestir, dosyadanKucukGorsel, hafifGorsel, type HaberBlok } from '../../utils/gorsel';
import { uploadDataUrl } from '../../services/uploadService';

interface Props {
  value: string;
  onChange: (v: string) => void;
  /** Fotoğraf yüklenirken true (üst form yayın düğmesini kilitler) */
  onBusy?: (b: boolean) => void;
}

const inputCls =
  'w-full bg-neutral-900 border border-neutral-700 rounded-xl px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-rose-500 font-medium';

/** Yazdıkça boyu uzayan metin kutusu (içinde kaydırma çubuğu çıkmaz) */
const AutoText: React.FC<{ value: string; onChange: (v: string) => void; placeholder?: string }> = ({ value, onChange, placeholder }) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return (
    <textarea
      ref={ref}
      rows={3}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`${inputCls} resize-none overflow-hidden leading-relaxed`}
    />
  );
};

const IkonBtn: React.FC<{ onClick: () => void; label: string; disabled?: boolean; tehlike?: boolean; children: React.ReactNode }> = ({
  onClick,
  label,
  disabled,
  tehlike,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-label={label}
    title={label}
    className={`p-1.5 rounded-lg bg-neutral-800 disabled:opacity-40 ${tehlike ? 'text-rose-300' : 'text-neutral-300'}`}
  >
    {children}
  </button>
);

/**
 * Haber metni editörü: paragraf ve fotoğraf blokları, yukarıdan aşağıya haberde göründüğü sırayla.
 * Çıktı düz metindir (fotoğraflar [[img:url|alt yazı]] satırı).
 * - Alttaki "Fotoğraf ekle" birden fazla fotoğraf seçtirir, seçilenler sırayla eklenir.
 * - Her bloğun başlığındaki "altına fotoğraf" simgesi fotoğrafı o bloğun hemen altına koyar.
 */
export const NewsContentEditor: React.FC<Props> = ({ value, onChange, onBusy }) => {
  const [bloklar, setBloklar] = useState<HaberBlok[]>(() => {
    const b = blokAyir(value);
    return b.length ? b : [{ t: 'p', metin: '' }];
  });
  const [yukleniyor, setYukleniyor] = useState<{ sira: number; toplam: number } | null>(null);
  const [hata, setHata] = useState('');
  const dosyaRef = useRef<HTMLInputElement>(null);
  const hedef = useRef(0);
  // Yükleme sürerken yapılan değişiklikler kaybolmasın: hep en güncel liste kullanılır
  const bRef = useRef(bloklar);
  bRef.current = bloklar;

  useEffect(() => {
    onBusy?.(yukleniyor !== null);
  }, [yukleniyor, onBusy]);

  const yaz = (yeni: HaberBlok[]) => {
    bRef.current = yeni;
    setBloklar(yeni);
    onChange(blokBirlestir(yeni));
  };
  const guncelle = (i: number, b: HaberBlok) => yaz(bRef.current.map((x, k) => (k === i ? b : x)));
  const sil = (i: number) => {
    const k = bRef.current.filter((_, j) => j !== i);
    yaz(k.length ? k : [{ t: 'p', metin: '' }]);
  };
  const tasi = (i: number, d: -1 | 1) => {
    const j = i + d;
    const k = [...bRef.current];
    if (j < 0 || j >= k.length) return;
    [k[i], k[j]] = [k[j], k[i]];
    yaz(k);
  };
  const paragrafEkle = (i: number) => {
    const k = [...bRef.current];
    k.splice(Math.min(i, k.length), 0, { t: 'p', metin: '' });
    bRef.current = k;
    setBloklar(k); // boş paragraf metne yansımaz
  };

  const gorselSec = (i: number) => {
    hedef.current = i;
    dosyaRef.current?.click();
  };

  const dosyaGeldi = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const dosyalar = Array.from(e.target.files || []);
    e.target.value = '';
    if (!dosyalar.length) return;
    setHata('');
    const uygun = dosyalar.filter((f) => f.type.startsWith('image/') && f.size <= 20 * 1024 * 1024);
    if (uygun.length < dosyalar.length) setHata('Fotoğraf olmayan veya 20 MB üstü dosyalar atlandı.');
    if (!uygun.length) return;
    let konum = hedef.current;
    try {
      for (let n = 0; n < uygun.length; n++) {
        setYukleniyor({ sira: n + 1, toplam: uygun.length });
        const url = await uploadDataUrl(await dosyadanKucukGorsel(uygun[n]));
        const k = [...bRef.current];
        k.splice(Math.min(konum, k.length), 0, { t: 'img', url, yazi: '' });
        konum += 1;
        yaz(k);
      }
    } catch (err: any) {
      setHata(err?.message || 'Fotoğraf yüklenemedi. Tekrar deneyin.');
    } finally {
      setYukleniyor(null);
    }
  };

  const mesgul = yukleniyor !== null;
  const bos = bloklar.length === 1 && bloklar[0].t === 'p' && !bloklar[0].metin;

  return (
    <div className="space-y-2">
      <input ref={dosyaRef} type="file" accept="image/*" multiple className="hidden" onChange={dosyaGeldi} />

      {bloklar.map((b, i) => (
        <div
          key={i}
          className={`rounded-xl border p-2 space-y-1.5 ${b.t === 'img' ? 'border-amber-500/60 bg-amber-500/10' : 'border-neutral-700 bg-neutral-900/40'}`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[10px] font-black rounded px-1.5 py-0.5 ${b.t === 'img' ? 'bg-amber-600 text-white' : 'bg-neutral-700 text-neutral-200'}`}>
              {i + 1} · {b.t === 'img' ? 'Fotoğraf' : 'Paragraf'}
            </span>
            <div className="flex gap-1">
              <IkonBtn onClick={() => gorselSec(i + 1)} label="Bunun altına fotoğraf ekle" disabled={mesgul}>
                <ImagePlus className="w-3.5 h-3.5" />
              </IkonBtn>
              <IkonBtn onClick={() => tasi(i, -1)} label="Yukarı taşı" disabled={i === 0}>
                <ArrowUp className="w-3.5 h-3.5" />
              </IkonBtn>
              <IkonBtn onClick={() => tasi(i, 1)} label="Aşağı taşı" disabled={i === bloklar.length - 1}>
                <ArrowDown className="w-3.5 h-3.5" />
              </IkonBtn>
              <IkonBtn onClick={() => sil(i)} label="Sil" tehlike>
                <Trash2 className="w-3.5 h-3.5" />
              </IkonBtn>
            </div>
          </div>
          {b.t === 'p' ? (
            <AutoText
              value={b.metin}
              onChange={(v) => guncelle(i, { t: 'p', metin: v })}
              placeholder={bos ? 'Haber metnini buraya yazın veya yapıştırın. Fotoğrafları aşağıdaki "Fotoğraf ekle" ile ekleyin.' : 'Paragraf metni…'}
            />
          ) : (
            <div className="flex items-start gap-2">
              <img src={hafifGorsel(b.url, 320)} alt="" className="w-24 h-16 rounded-lg object-cover bg-neutral-800 shrink-0" />
              <input
                type="text"
                value={b.yazi}
                maxLength={120}
                onChange={(e) => guncelle(i, { ...b, yazi: e.target.value })}
                placeholder="Alt yazı (isteğe bağlı)"
                className={inputCls}
              />
            </div>
          )}
        </div>
      ))}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => gorselSec(bloklar.length)}
          disabled={mesgul}
          className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-[12px] font-black"
        >
          {mesgul ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}
          {mesgul ? `Yükleniyor ${yukleniyor!.sira}/${yukleniyor!.toplam}` : 'Fotoğraf ekle'}
        </button>
        <button
          type="button"
          onClick={() => paragrafEkle(bloklar.length)}
          className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-neutral-600 text-neutral-200 hover:text-white text-[12px] font-black"
        >
          <Plus className="w-4 h-4" /> Paragraf ekle
        </button>
      </div>
      {hata && <p className="text-[11px] text-rose-300 font-semibold">{hata}</p>}
      <p className="text-[10.5px] text-neutral-500 leading-snug">
        Birden fazla fotoğrafı birlikte seçebilirsiniz; sırayla eklenir. Sıra, haberde yukarıdan aşağıya göründüğü gibidir. Başlık altındaki kalın özet her zaman en üstte çıkar.
      </p>
    </div>
  );
};
