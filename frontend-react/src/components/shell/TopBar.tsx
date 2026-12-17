/**
 * TopBar — 32px persistent top bar
 * Brand | Property Switcher | User Avatar | Notifications
 */

import React, { useState } from 'react';
import { Building2, LogOut, UserCheck, ChevronDown, Menu, Sun, Moon, ZoomIn, ZoomOut, Maximize2, Minimize2 } from 'lucide-react';
import { Hotel, AuthUser } from '../../types';
import { useRoleView } from '../../hooks/useRoleView';
import { NotificationSystem } from '../NotificationSystem';

interface TopBarProps {
  hotels: Hotel[];
  activeHotel: string;
  onHotelChange: (hotelId: string) => void;
  authUser: AuthUser | null;
  onLogout: () => void;
  canViewAllHotels?: boolean;
  notificationsCount?: number;
  onNotificationsClick?: () => void;
  onMenuClick?: () => void;
  theme?: 'dark' | 'light';
  onToggleTheme?: () => void;
  globalZoom?: number;
  onGlobalZoomChange?: (z: number) => void;
  isFullScreenReport?: boolean;
  onToggleFullScreenReport?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  hotels,
  activeHotel,
  onHotelChange,
  authUser,
  onLogout,
  canViewAllHotels = true,
  notificationsCount = 0,
  onNotificationsClick,
  onMenuClick,
  theme = 'dark',
  onToggleTheme,
  globalZoom = 100,
  onGlobalZoomChange,
  isFullScreenReport = false,
  onToggleFullScreenReport,
}) => {
  const roleView = useRoleView(authUser);
  const activeHotelObj = hotels.find(h => h.id === activeHotel);
  const activeHotelName = activeHotel === 'all'
    ? 'All Nile Hotels (Consolidated)'
    : (activeHotelObj?.name || activeHotel);

  return (
    <header className="min-h-[48px] bg-slate-950/95 backdrop-blur-sm border-b border-slate-800/80 px-3 lg:px-4 py-1.5 flex items-center justify-between gap-3">
      {/* Left: Brand & Property Context */}
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {/* Hamburger Menu (Mobile) */}
        <button
          onClick={onMenuClick}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors"
          aria-label="Open Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Brand */}
        <div className="flex items-center gap-2">
          <div className="relative flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-amber-400 via-amber-500 to-amber-700 text-slate-950 font-black shadow-sm shadow-amber-500/25 border border-amber-300/60">
            <span className="text-xs tracking-tighter">CA</span>
            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-slate-950 flex items-center justify-center">
              <UserCheck className="w-1.5 h-1.5 text-slate-950 stroke-[2.5]" />
            </div>
          </div>
          <div className="hidden sm:block">
            <h1 className="text-sm font-extrabold tracking-tight text-white">Audit</h1>
            <p className="text-[10px] text-slate-400">Nile Hospitality Governance Engine</p>
          </div>
        </div>

        {/* Property Switcher */}
        <div className="hidden md:flex items-center gap-2 ml-2 pl-2 border-l border-slate-800">
          <Building2 className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <select
            aria-label="Select Hotel"
            value={activeHotel}
            onChange={(e) => onHotelChange(e.target.value)}
            className="bg-slate-900/50 border border-slate-700/50 hover:border-slate-600 rounded-lg px-2 py-1 text-xs text-slate-100 font-medium focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer pr-6 appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2212%22 height=%2212%22 viewBox=%220 0 12 12%22><path fill=%22%2394a3b8%22 d=%22M3 5l3 3 3-3z%22/>')] bg-right bg-no-repeat bg-[length:12px_12px] bg-[position:right_6px_center]"
          >
            {canViewAllHotels && (
              <option value="all" className="bg-slate-900 text-amber-300 font-semibold">
                All Nile Hotels (Consolidated)
              </option>
            )}
            {hotels.map((h) => (
              <option key={h.id} value={h.id} className="bg-slate-900 text-slate-100">
                {h.name} ({h.rooms_count} Rooms)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: Notifications, Theme Toggle, User, Logout */}
      <div className="flex items-center gap-2">
        {/* Global Magnification Controls */}
        {onGlobalZoomChange && (
          <div className="hidden sm:flex items-center bg-slate-950/80 border border-slate-800 rounded-xl px-1.5 py-1 gap-0.5 text-xs">
            <button
              onClick={() => onGlobalZoomChange(Math.max(75, globalZoom - 10))}
              disabled={globalZoom <= 75}
              className="p-1 rounded-lg text-slate-400 hover:text-white disabled:opacity-40"
              aria-label="Global Zoom Out"
              title="Global Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px] font-semibold text-amber-400 px-1 min-w-[38px] text-center">
              {globalZoom}%
            </span>
            <button
              onClick={() => onGlobalZoomChange(Math.min(150, globalZoom + 10))}
              disabled={globalZoom >= 150}
              className="p-1 rounded-lg text-slate-400 hover:text-white disabled:opacity-40"
              aria-label="Global Zoom In"
              title="Global Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Global Full-Screen Report Toggle */}
        {onToggleFullScreenReport && (
          <button
            onClick={onToggleFullScreenReport}
            className={`hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-medium transition-all ${
              isFullScreenReport
                ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
            }`}
            aria-label="Toggle Full-Screen Report"
            title="Toggle Full-Screen Report"
          >
            {isFullScreenReport ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span className="hidden lg:inline">{isFullScreenReport ? 'Exit Full' : 'Fullscreen'}</span>
          </button>
        )}

        {/* Theme Toggle */}
        <button
          onClick={onToggleTheme}
          aria-label="Toggle Theme"
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-sky-400" />}
        </button>

        {/* Notifications Bell */}
        <NotificationSystem
          notificationsCount={notificationsCount}
          onNotificationsClick={onNotificationsClick}
        />

        {/* User Menu */}
        {authUser && (
          <div className="relative">
            <button
              className="flex items-center gap-1.5 bg-slate-900/50 border border-slate-700/50 hover:border-slate-600 rounded-lg px-2 py-1 text-xs transition-colors"
              aria-label="User Menu"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="font-semibold text-slate-200 hidden md:inline pr-1">
                {authUser.display_name}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>
            {/* Dropdown would go here - simplified for now */}
          </div>
        )}

        {/* Logout */}
        {authUser && (
          <button
            onClick={onLogout}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800/50 transition-colors"
            aria-label="Sign Out"
            title="Sign Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        )}
      </div>
    </header>
  );
};

export default TopBar;