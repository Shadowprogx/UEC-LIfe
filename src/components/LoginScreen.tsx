import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  UserCheck,
} from 'lucide-react';
import uecDomeClean from '../assets/images/uec_dome_clean_1794724375967.jpg';
import type { UserRole } from '../data/facultyPortalData';

interface LoginScreenProps {
  onLogin: (payload?: { universityId?: string; role?: UserRole }) => void;
}

const ROLE_OPTIONS: {
  value: UserRole;
  label: string;
  idPlaceholder: string;
  icon: typeof GraduationCap;
}[] = [
  {
    value: 'Student',
    label: 'Student',
    idPlaceholder: 'University ID (Numbers Only)',
    icon: GraduationCap,
  },
  {
    value: 'Doctor',
    label: 'Doctor',
    idPlaceholder: 'Faculty ID (e.g. DR-101)',
    icon: BookOpen,
  },
  {
    value: 'Teaching Assistant',
    label: 'Teaching Assistant',
    idPlaceholder: 'TA ID (e.g. TA-201)',
    icon: UserCheck,
  },
];

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [role, setRole] = useState<UserRole>('Student');
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [universityId, setUniversityId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const roleDropdownRef = useRef<HTMLDivElement>(null);

  const activeRoleMeta =
    ROLE_OPTIONS.find((opt) => opt.value === role) || ROLE_OPTIONS[0];
  const ActiveRoleIcon = activeRoleMeta.icon;

  useEffect(() => {
    if (!roleMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        roleDropdownRef.current &&
        !roleDropdownRef.current.contains(event.target as Node)
      ) {
        setRoleMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setRoleMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [roleMenuOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedId = universityId.trim();
    const defaultId =
      role === 'Doctor' ? 'DR-101' : role === 'Teaching Assistant' ? 'TA-201' : '26100477';

    onLogin({
      universityId: cleanedId || defaultId,
      role,
    });
  };

  return (
    <div
      data-no-tactile="true"
      className="relative flex flex-col justify-between w-full min-h-screen min-h-dvh overflow-hidden select-none"
      style={{
        background: 'linear-gradient(180deg, #0E1B54 0%, #1D1F60 48%, #3B196C 100%)',
      }}
    >
      {/* Seamlessly Blended Ribbed Golden-Bronze Dome Backdrop */}
      <div
        className="absolute inset-x-0 top-[138px] flex justify-center pointer-events-none"
        style={{
          maskImage:
            'radial-gradient(ellipse 72% 66% at 50% 48%, rgba(0,0,0,1) 28%, rgba(0,0,0,0.68) 54%, rgba(0,0,0,0) 86%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 72% 66% at 50% 48%, rgba(0,0,0,1) 28%, rgba(0,0,0,0.68) 54%, rgba(0,0,0,0) 86%)',
        }}
        aria-hidden="true"
      >
        <div
          style={{
            maskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.92) 14%, rgba(0,0,0,1) 52%, rgba(0,0,0,0) 86%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.92) 14%, rgba(0,0,0,1) 52%, rgba(0,0,0,0) 86%)',
          }}
        >
          <img
            src={uecDomeClean}
            alt=""
            loading="eager"
            decoding="async"
            fetchPriority="high"
            referrerPolicy="no-referrer"
            className="w-[460px] max-w-none h-[460px] object-contain opacity-[0.62] brightness-[0.76] contrast-[1.36] saturate-[0.9] mix-blend-lighten"
          />
        </div>
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 flex flex-col items-center px-7 pt-[64px] pb-4 w-full flex-1">
        {/* Official UEC Logo */}
        <img
          src="/assets/aistudio/uec_logo_official_d32b3238.png"
          alt="University of East Capital"
          loading="eager"
          decoding="async"
          fetchPriority="high"
          referrerPolicy="no-referrer"
          className="w-[188px] h-auto object-contain select-none pointer-events-none"
        />

        {/* Glassmorphic Role-Aware Login Form */}
        <form onSubmit={handleSubmit} className="w-full mt-[92px] space-y-[13px]">
          {/* 1. Unified Transparent Expanding Role Bar */}
          <div ref={roleDropdownRef} className="w-full">
            <div
              className="w-full rounded-[10px] overflow-hidden transition-all duration-200"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: roleMenuOpen
                  ? '1px solid rgba(250, 238, 190, 0.45)'
                  : '1px solid rgba(255, 255, 255, 0.28)',
                backdropFilter: 'blur(6px)',
              }}
            >
              <button
                type="button"
                onClick={() => setRoleMenuOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={roleMenuOpen}
                aria-label="Select portal role"
                className="w-full h-[46px] px-4 flex items-center justify-between gap-3 cursor-pointer focus:outline-none"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <ActiveRoleIcon
                    className="w-[17px] h-[17px] text-[#FAEEBE] shrink-0"
                    strokeWidth={1.75}
                  />
                  <span className="text-white text-[13.5px] font-sans font-medium truncate">
                    {activeRoleMeta.label}
                  </span>
                </span>
                <ChevronDown
                  className="w-[17px] h-[17px] text-white/85 shrink-0 transition-transform duration-200"
                  style={{
                    transform: roleMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                  }}
                  strokeWidth={1.85}
                />
              </button>

              <div
                className="grid transition-[grid-template-rows] duration-200 ease-out"
                style={{ gridTemplateRows: roleMenuOpen ? '1fr' : '0fr' }}
              >
                <div className="overflow-hidden">
                  <div
                    role="listbox"
                    aria-label="Portal roles"
                    className="border-t border-white/15 divide-y divide-white/10"
                  >
                    {ROLE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const isSelected = role === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          tabIndex={roleMenuOpen ? 0 : -1}
                          onClick={() => {
                            if (role !== opt.value) {
                              setRole(opt.value);
                              setUniversityId('');
                            }
                            setRoleMenuOpen(false);
                          }}
                          className="w-full h-[44px] px-4 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors hover:bg-white/10"
                          style={{
                            backgroundColor: isSelected
                              ? 'rgba(255, 255, 255, 0.08)'
                              : 'transparent',
                          }}
                        >
                          <span className="flex items-center gap-3 min-w-0">
                            <Icon
                              className="w-[16px] h-[16px] shrink-0"
                              style={{
                                color: isSelected
                                  ? '#FAEEBE'
                                  : 'rgba(255, 255, 255, 0.78)',
                              }}
                              strokeWidth={1.75}
                            />
                            <span
                              className="text-[13.5px] font-sans font-medium truncate"
                              style={{ color: isSelected ? '#FAEEBE' : '#FFFFFF' }}
                            >
                              {opt.label}
                            </span>
                          </span>

                          {isSelected && (
                            <Check
                              className="w-4 h-4 text-[#FAEEBE] shrink-0"
                              strokeWidth={2.2}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 2. University / Faculty ID */}
          <div
            className="w-full h-[48px] rounded-[10px] px-4 flex items-center gap-3 focus-within:ring-2 focus-within:ring-[#DFD0B8]"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              backdropFilter: 'blur(5px)',
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-[17px] h-[17px] text-white/85 shrink-0"
              aria-hidden="true"
            >
              <rect x="3" y="6.5" width="18" height="12.5" rx="2" stroke="currentColor" strokeWidth="1.65" />
              <path
                d="M9 6.5V5A1.5 1.5 0 0 1 10.5 3.5h3A1.5 1.5 0 0 1 15 5v1.5"
                stroke="currentColor"
                strokeWidth="1.65"
              />
              <circle cx="8.5" cy="11.8" r="1.45" stroke="currentColor" strokeWidth="1.45" />
              <path
                d="M6.2 15.6c.48-1.05 1.35-1.55 2.3-1.55s1.82.5 2.3 1.55"
                stroke="currentColor"
                strokeWidth="1.45"
                strokeLinecap="round"
              />
              <line x1="13.5" y1="11.3" x2="17.5" y2="11.3" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
              <line x1="13.5" y1="14.6" x2="17.5" y2="14.6" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
            </svg>
            <input
              type="text"
              inputMode={role === 'Student' ? 'numeric' : 'text'}
              value={universityId}
              onChange={(e) => {
                const raw = e.target.value;
                setUniversityId(role === 'Student' ? raw.replace(/\D/g, '') : raw);
              }}
              placeholder={activeRoleMeta.idPlaceholder}
              aria-label={activeRoleMeta.idPlaceholder}
              className="w-full bg-transparent text-white placeholder-white/85 text-[13.5px] font-sans focus:outline-none tabular-nums"
            />
          </div>

          {/* 3. Password Input */}
          <div
            className="w-full h-[48px] rounded-[10px] pl-4 pr-1.5 flex items-center gap-3 focus-within:ring-2 focus-within:ring-[#DFD0B8]"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              backdropFilter: 'blur(5px)',
            }}
          >
            <Lock className="w-[17px] h-[17px] text-white/85 shrink-0" strokeWidth={1.65} />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
              }}
              placeholder="Password"
              aria-label="Password"
              className="w-full bg-transparent text-white placeholder-white/85 text-[13.5px] font-sans focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/85 hover:text-white transition-colors rounded-lg cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#DFD0B8]"
            >
              {showPassword ? (
                <Eye className="w-[18px] h-[18px]" strokeWidth={1.65} />
              ) : (
                <EyeOff className="w-[18px] h-[18px]" strokeWidth={1.65} />
              )}
            </button>
          </div>

          {/* Primary Login Button */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full h-[46px] rounded-[10px] bg-[#FAEEBE] text-[#1A1B38] font-sans font-semibold text-[13.5px] shadow-[0_6px_18px_rgba(0,0,0,0.22)] hover:brightness-105 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Login
            </button>
          </div>
        </form>
      </div>

      {/* Bottom Right Sweeping Wave Decoration */}
      <div className="relative w-full pointer-events-none mt-auto pb-5">
        <svg
          viewBox="0 0 430 68"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-auto block"
          preserveAspectRatio="none"
        >
          <path
            d="M 0 38 C 125 58, 250 42, 360 12 C 390 4, 412 1, 430 0 L 430 34 C 350 38, 250 56, 125 60 C 70 62, 28 56, 0 48 Z"
            fill="#8E84C2"
            fillOpacity="0.16"
          />
          <path
            d="M 168 48 C 258 36, 344 20, 430 14 L 430 33 C 346 34, 256 42, 168 48 Z"
            fill="#DCD0BA"
          />
        </svg>
      </div>
    </div>
  );
}
