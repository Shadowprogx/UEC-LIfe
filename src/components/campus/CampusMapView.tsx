import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MapPin, Maximize2, Minimize2, Search, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export interface CampusMapViewProps {
  onBack?: () => void;
}

type DioramaCategory = 'All' | 'Academic' | 'Sports & Dining' | 'Landmarks';

interface DioramaLandmark {
  id: string;
  num: string;
  ar: string;
  en: string;
  category: Exclude<DioramaCategory, 'All'>;
}

const DIORAMA_LANDMARKS: DioramaLandmark[] = [
  { id: 'bldg_8', num: '8', ar: 'المبنى الرئيسي UEC (الإدارة)', en: 'UEC Main Administration Building', category: 'Landmarks' },
  { id: 'bldg_1', num: '1', ar: 'المكتبة المركزية', en: 'Central Library', category: 'Academic' },
  { id: 'bldg_2', num: '2', ar: 'مبنى C الأكاديمي', en: 'Building C (3 Floors)', category: 'Academic' },
  { id: 'bldg_3', num: '3', ar: 'مبنى B الأكاديمي', en: 'Building B (2 Floors)', category: 'Academic' },
  { id: 'bldg_4', num: '4', ar: 'مبنى D1 & D2', en: 'Building D1 & D2', category: 'Academic' },
  { id: 'bldg_5', num: '5', ar: 'القاعة ذات السقف الأزرق', en: 'Slate-Blue Roof Hall', category: 'Academic' },
  { id: 'bldg_6', num: '6', ar: 'المبنى الأكاديمي الغربي', en: 'West Academic Block', category: 'Academic' },
  { id: 'bldg_7', num: '7', ar: 'المبنى الأكاديمي التوأم', en: 'Twin Academic Block', category: 'Academic' },
  { id: 'bldg_m', num: '13', ar: 'مبنى M', en: 'Building M', category: 'Academic' },
  { id: 'workshops', num: '12', ar: 'الجراج المظلل (تاندة السيارات)', en: 'Shaded Canopy Parking Garage', category: 'Landmarks' },
  { id: 'zone_11', num: '11', ar: 'المجمع الرياضي وملاعب البادل', en: 'Football Pitch & Blue Padel Courts', category: 'Sports & Dining' },
  { id: 'zone_10', num: '10', ar: 'الفود كورت الصغير', en: 'Mini Food Court', category: 'Sports & Dining' },
  { id: 'zone_9', num: '9', ar: 'ساحة المظلات وحديقة الطلاب', en: 'Student Umbrellas Plaza', category: 'Sports & Dining' },
  { id: 'park_15', num: '15', ar: 'الحديقة الوسطى', en: 'Central Park', category: 'Landmarks' },
  { id: 'rotunda_18', num: '18', ar: 'البهو الدائري والقبة', en: 'Circular Rotunda & Dome', category: 'Landmarks' },
  { id: 'helipad_14', num: '14', ar: 'الأرض الصحراوية المسوّرة', en: 'High-Walled Desert Zone', category: 'Landmarks' },
  { id: 'stairs_16', num: '16', ar: 'مدخل السلم والممر', en: 'Descending Stairs Entrance', category: 'Landmarks' },
  { id: 'parking_17', num: '17', ar: 'ساحة انتظار السيارات الجنوبية', en: 'South Parking Lot', category: 'Landmarks' },
  { id: 'spine_19', num: '19', ar: 'المحور الشرقي - كتلة 1', en: 'Eastern Spine Block 1', category: 'Academic' },
  { id: 'spine_20', num: '20', ar: 'المحور الشرقي - كتلة 2', en: 'Eastern Spine Block 2', category: 'Academic' },
  { id: 'spine_21', num: '21', ar: 'المحور الشرقي - كتلة 3', en: 'Eastern Spine Block 3', category: 'Academic' },
  { id: 'spine_22', num: '22', ar: 'المحور الشرقي - كتلة 4', en: 'Eastern Spine Block 4', category: 'Academic' },
  { id: 'spine_23', num: '23', ar: 'المحور الشرقي - كتلة 5', en: 'Eastern Spine Block 5', category: 'Academic' },
  { id: 'spine_24', num: '24', ar: 'المحور الشرقي - كتلة 6', en: 'Eastern Spine Block 6', category: 'Academic' },
  { id: 'spine_25', num: '25', ar: 'المحور الشرقي - كتلة 7', en: 'Eastern Spine Block 7', category: 'Academic' },
  { id: 'spine_26', num: '26', ar: 'المحور الشرقي - كتلة 8', en: 'Eastern Spine Block 8', category: 'Academic' },
  { id: 'lawns_27', num: '27', ar: 'الحدائق الشرقية الشمالية', en: 'North-East Lawns', category: 'Landmarks' },
  { id: 'lawns_28', num: '28', ar: 'الحدائق الشرقية الجنوبية', en: 'South-East Lawns', category: 'Landmarks' },
  { id: 'annex_29', num: '29', ar: 'ملحق مبنى 6 الجنوبي', en: 'Building 6 South Annex', category: 'Academic' },
];

const CATEGORIES: DioramaCategory[] = ['All', 'Academic', 'Sports & Dining', 'Landmarks'];

export function CampusMapView({ onBack }: CampusMapViewProps) {
  const { isDark } = useTheme();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<DioramaCategory>('All');
  const [activeLandmarkId, setActiveLandmarkId] = useState<string>('bldg_8');
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  const filteredLandmarks = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();
    return DIORAMA_LANDMARKS.filter((item) => {
      const matchesCat = categoryFilter === 'All' || item.category === categoryFilter;
      if (!matchesCat) return false;
      if (!normalizedQuery) return true;
      return (
        item.num.includes(normalizedQuery) ||
        item.ar.toLowerCase().includes(normalizedQuery) ||
        item.en.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [categoryFilter, searchQuery]);

  const handleFocusLandmark = (id: string) => {
    setActiveLandmarkId(id);
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'UEC_FOCUS_LANDMARK', id },
      '*'
    );
    if (!isFullscreen && typeof window !== 'undefined' && window.scrollY > 120) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      className="min-h-screen min-h-dvh w-full pb-28 transition-colors duration-200"
      style={{
        background: 'var(--bg-primary)',
        color: 'var(--text-primary)',
      }}
    >
      {/* Standard UEC Life Page Header */}
      <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Home"
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl text-[var(--text-primary)] hover:opacity-75 transition-opacity cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0">
            <h1 className="font-serif font-bold text-[20px] text-[var(--text-primary)] leading-tight truncate">
              3D Campus Map
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsFullscreen(true)}
          aria-label="Expand full campus map"
          className="min-w-[40px] min-h-[40px] px-3 rounded-xl flex items-center justify-center gap-1.5 text-[11.5px] font-sans font-semibold transition-opacity hover:opacity-85 active:scale-95 cursor-pointer shrink-0"
          style={{
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-accent)',
          }}
        >
          <Maximize2 className="w-4 h-4" />
          <span>Expand</span>
        </button>
      </div>

      <div className="px-4 space-y-4">
        {/* Framed Interactive 3D Map Card (expands seamlessly to fullscreen without reloading) */}
        <div className="relative w-full h-[52dvh] min-h-[380px] max-h-[470px]">
          <div
            className={
              isFullscreen
                ? 'fixed inset-0 z-50 w-full h-screen h-dvh bg-[#08090b] overflow-hidden'
                : 'relative w-full h-full rounded-[22px] bg-[#08090b] overflow-hidden'
            }
            style={
              isFullscreen
                ? undefined
                : {
                    border: isDark ? '1px solid var(--border-color)' : '1px solid var(--border-tan)',
                    boxShadow: 'var(--shadow-card)',
                  }
            }
          >
            {/* Exit Fullscreen control shown only when expanded */}
            {isFullscreen && (
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                aria-label="Exit fullscreen map"
                className="absolute top-[14px] right-3 z-20 w-9 h-9 rounded-full flex items-center justify-center text-[#f5be35] active:scale-95 transition-transform cursor-pointer"
                style={{
                  background: 'rgba(28, 28, 32, 0.94)',
                  border: '1px solid rgba(255, 238, 200, 0.18)',
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.55)',
                }}
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            )}

            {/* Subtle loading shimmer while the 3D scene initializes */}
            {!isLoaded && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[#08090b] pointer-events-none">
                <div className="w-8 h-8 rounded-full border-2 border-[#f5be35]/25 border-t-[#f5be35] animate-spin" />
                <span className="text-[12px] font-sans font-semibold tracking-wide text-[#f5f2eb]/75">
                  Loading 3D Campus Map...
                </span>
              </div>
            )}

            {/* Interactive Three.js 3D Campus Diorama */}
            <iframe
              ref={iframeRef}
              src="/campus-map-3d.html"
              title="University of East Capital — Interactive 3D Campus Map"
              onLoad={() => setIsLoaded(true)}
              className="w-full h-full border-0 block bg-[#08090b]"
              allow="fullscreen"
            />
          </div>
        </div>

        {/* Search & Category Filter for the 29 3D Map Landmarks */}
        <div className="space-y-2.5">
          <div
            className="h-[44px] rounded-[14px] px-3.5 flex items-center gap-2.5"
            style={{
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-color)',
            }}
          >
            <Search className="w-4 h-4 text-[var(--text-accent-muted)] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search building #1–29, Library, Padel, Food Court..."
              aria-label="Search campus landmarks"
              className="flex-1 min-w-0 bg-transparent text-[13px] font-sans text-[var(--text-primary)] placeholder:text-[var(--text-placeholder)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORIES.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className="h-[34px] px-3.5 rounded-full text-[11.5px] font-sans font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--pill-active-bg)',
                          color: 'var(--pill-active-text)',
                        }
                      : {
                          backgroundColor: 'var(--bg-card)',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tappable 3D Landmarks Directory */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <p className="text-[11px] font-sans font-semibold uppercase tracking-[0.06em] text-[var(--text-accent-muted)]">
              Campus Landmarks ({filteredLandmarks.length})
            </p>
          </div>

          {filteredLandmarks.length === 0 ? (
            <div
              className="rounded-[16px] p-5 text-center space-y-1.5"
              style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-color)',
              }}
            >
              <MapPin className="w-5 h-5 mx-auto text-[var(--text-accent-muted)]" />
              <p className="text-[13px] font-sans font-semibold text-[var(--text-primary)]">
                No matching landmarks
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredLandmarks.map((item) => {
                const isSelected = activeLandmarkId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleFocusLandmark(item.id)}
                    className="w-full text-left rounded-[14px] px-3.5 py-2.5 flex items-center justify-between gap-3 transition-transform active:scale-[0.99] cursor-pointer"
                    style={{
                      backgroundColor: isSelected ? 'var(--bg-card-accent)' : 'var(--bg-card)',
                      border: isSelected
                        ? '1.5px solid var(--btn-primary-bg)'
                        : '1px solid var(--border-color)',
                      boxShadow: 'var(--shadow-card)',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[12px] font-sans font-extrabold shrink-0 tabular-nums"
                        style={
                          isSelected
                            ? {
                                backgroundColor: '#f5be35',
                                color: '#141311',
                              }
                            : {
                                backgroundColor: isDark ? '#181A24' : '#1D1E44',
                                color: '#f5be35',
                                border: '1px solid rgba(245, 190, 53, 0.45)',
                              }
                        }
                      >
                        {item.num}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-sans font-bold text-[var(--text-primary)] truncate">
                          {item.en}
                        </p>
                        <p className="text-[11.5px] font-sans text-[var(--text-secondary)] truncate">
                          {item.ar}
                        </p>
                      </div>
                    </div>
                    <MapPin className="w-4 h-4 text-[var(--text-accent-muted)] shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
