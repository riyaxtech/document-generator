import React from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  FolderOpen,
  Building2,
  Settings,
  Phone,
  Mail,
  X,
} from 'lucide-react';
import BrandLogo from './BrandLogo';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'create', label: 'Create Document', icon: FilePlus2 },
  { id: 'documents', label: 'My Documents', icon: FolderOpen },
  { id: 'profile', label: 'Business Profile', icon: Building2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  activeTab,
  onNavigate,
  businessProfile,
  mobileOpen,
  onCloseMobile,
  documentCount,
}) {
  const content = (
    <aside className="w-64 h-full bg-[#06452F] text-[#FFF5E5] flex flex-col justify-between border-r border-[#003D2B] select-none">
      {/* Top Branding */}
      <div>
        <div className="px-5 pt-6 pb-5 border-b border-[#D6A536]/30 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <BrandLogo
              logoDataUrl={businessProfile?.logoDataUrl}
              businessName={businessProfile?.businessName || 'RiyaX'}
              variant="dark"
              maxHeightClass="max-h-20"
              maxWidthClass="max-w-[180px]"
            />
            <div className="mt-3 font-serif font-bold text-lg tracking-wide text-white leading-tight">
              {businessProfile?.businessName || 'RiyaX'}
            </div>
            <p className="mt-0.5 text-xs text-[#EBCB83] font-medium tracking-wide leading-relaxed">
              {businessProfile?.tagline || 'Your Vision. Our Technology.'}
            </p>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded text-[#EBCB83] hover:bg-[#003D2B]"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="px-3 py-5 space-y-1.5" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  if (onCloseMobile) onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-md text-sm font-medium transition-colors duration-150 ${
                  isActive
                    ? 'bg-[#003D2B] text-[#FFFFFF] border-l-2 border-[#D6A536] shadow-sm'
                    : 'text-[#FFF5E5]/85 hover:bg-[#003D2B]/65 hover:text-[#FFFFFF]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? 'text-[#D6A536]' : 'text-[#EBCB83]/80'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.id === 'documents' && documentCount > 0 && (
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#06452F] border border-[#D6A536]/40 text-[#EBCB83]">
                    {documentCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Contact & Version Info */}
      <div className="px-5 py-4 bg-[#003D2B]/70 border-t border-[#D6A536]/30 text-xs space-y-2.5">
        <div className="space-y-1.5">
          <div className="text-[10px] uppercase tracking-[0.15em] text-[#EBCB83]/80 font-semibold">
            Studio Contact
          </div>
          {businessProfile?.phone && (
            <div className="flex items-center gap-2 text-[#FFF5E5]/90">
              <Phone className="w-3.5 h-3.5 text-[#D6A536] shrink-0" />
              <span className="truncate">{businessProfile.phone}</span>
            </div>
          )}
          {businessProfile?.email && (
            <div className="flex items-center gap-2 text-[#FFF5E5]/90">
              <Mail className="w-3.5 h-3.5 text-[#D6A536] shrink-0" />
              <span className="truncate">{businessProfile.email}</span>
            </div>
          )}
        </div>
        <div className="pt-2 border-t border-[#D6A536]/20 flex items-center justify-between text-[11px] text-[#FFF5E5]/60">
          <span>RiyaX Studio</span>
          <span className="font-mono text-[#EBCB83]/80">v1.0.0</span>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block shrink-0 h-screen sticky top-0 no-print">
        {content}
      </div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-[#172B23]/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
}
