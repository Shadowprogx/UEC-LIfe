import { memo, useMemo } from 'react';
import { LogOut, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import type { FacultyMemberProfile } from '../../data/facultyPortalData';
import { AppSelect } from '../ui/AppSelect';

interface FacultyHeaderProps {
  member: FacultyMemberProfile;
  availableMembers: FacultyMemberProfile[];
  onSwitchMember: (member: FacultyMemberProfile) => void;
  onSignOut: () => void;
}

export const FacultyHeader = memo(function FacultyHeader({
  member,
  availableMembers,
  onSwitchMember,
  onSignOut,
}: FacultyHeaderProps) {
  const { isDark, toggleTheme } = useTheme();
  const isDoctor = member.role === 'Doctor';

  const memberOptions = useMemo(
    () =>
      availableMembers.map((m) => ({
        value: m.id,
        label: `${m.name} (${m.courseCode} — ${m.id})`,
      })),
    [availableMembers]
  );

  return (
    <header
      className="relative px-5 pt-5 pb-6 rounded-b-[28px] overflow-hidden shadow-lg"
      style={{
        background: isDark
          ? 'linear-gradient(155deg, #101742 0%, #1C2058 52%, #2F1C5E 100%)'
          : 'linear-gradient(155deg, #152154 0%, #1F235E 52%, #351E64 100%)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 -right-12 w-48 h-48 rounded-full opacity-25"
        style={{
          background: 'radial-gradient(circle, #DFD0B8 0%, rgba(223,208,184,0) 70%)',
        }}
      />

      {/* Top Row: Official Logo + Role Tag + Actions */}
      <div className="relative z-10 flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/assets/aistudio/uec_logo_official_d32b3238.png"
            alt="UEC"
            loading="eager"
            decoding="async"
            className="h-8 w-auto object-contain shrink-0"
          />
          <span
            className="px-2.5 py-1 rounded-full text-[10.5px] font-sans font-semibold tracking-wide shrink-0"
            style={{
              backgroundColor: isDoctor
                ? 'rgba(223, 208, 184, 0.20)'
                : 'rgba(56, 232, 198, 0.18)',
              color: isDoctor ? '#FAEEBE' : '#7BF7DE',
              border: isDoctor
                ? '1px solid rgba(223, 208, 184, 0.36)'
                : '1px solid rgba(56, 232, 198, 0.36)',
            }}
          >
            {isDoctor ? 'Faculty Doctor' : 'Teaching Assistant'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="w-9 h-9 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/18 text-white transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-[#FAEEBE]" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            className="w-9 h-9 rounded-full flex items-center justify-center bg-white/10 hover:bg-red-500/25 text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Faculty Profile Identity + Switcher */}
      <div className="relative z-10">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-sans text-[#DFD0B8]/85 uppercase tracking-wider font-semibold">
              {member.courseCode} • {member.courseTitle}
            </p>
            <h1 className="text-[22px] font-serif font-bold text-white leading-tight mt-0.5 truncate">
              {member.name}
            </h1>
            <p className="text-[11.5px] font-sans text-white/75 mt-1 truncate">
              {member.office} • {member.officeHours}
            </p>
          </div>
        </div>

        {/* Switch Faculty Account Selector */}
        <div className="mt-3.5">
          <AppSelect
            id="faculty-member-switcher"
            ariaLabel={`Switch ${member.role} account`}
            variant="glass"
            value={member.id}
            options={memberOptions}
            onChange={(nextId) => {
              const found = availableMembers.find((m) => m.id === nextId);
              if (found) onSwitchMember(found);
            }}
          />
        </div>
      </div>
    </header>
  );
});
