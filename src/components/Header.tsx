import { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useNotesStore } from '@/store/notesStore';
import {
  MenuIcon,
  SearchIcon,
  RefreshIcon,
  GridViewIcon,
  ListViewIcon,
  SettingsIcon,
  PersonIcon,
  CloudOffIcon,
  SyncIcon,
  CloseIcon,
} from './Icons';
import ImportModal from './ImportModal';

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const { user, logout } = useAuthStore();
  const { viewMode, setViewMode, searchQuery, setSearchQuery, sync, isOnline, pendingCount } = useNotesStore();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-google-gray-200 z-40">
        <div className="flex items-center h-full px-2">
          {/* Menu button and logo */}
          <div className="flex items-center">
            <button
              onClick={onMenuClick}
              className="p-3 rounded-full hover:bg-google-gray-100 transition-colors"
              aria-label="Menu"
            >
              <MenuIcon className="w-6 h-6 text-google-gray-600" />
            </button>
            <div className="flex items-center ml-1">
              <div className="w-10 h-10 flex items-center justify-center">
                <svg viewBox="0 0 48 48" className="w-10 h-10">
                  <path fill="#FFC107" d="M37,44H11c-1.7,0-3-1.3-3-3V7c0-1.7,1.3-3,3-3h26c1.7,0,3,1.3,3,3v34C40,42.7,38.7,44,37,44z" />
                  <path fill="#455A64" d="M28,8H16c-0.6,0-1,0.4-1,1v1c0,0.6,0.4,1,1,1h12c0.6,0,1-0.4,1-1V9C29,8.4,28.6,8,28,8z" />
                  <path fill="#FFF9C4" d="M20,14h-4c-0.6,0-1,0.4-1,1v4c0,0.6,0.4,1,1,1h4c0.6,0,1-0.4,1-1v-4C21,14.4,20.6,14,20,14z" />
                </svg>
              </div>
              <span className="text-[22px] text-google-gray-600 font-normal ml-1 hidden sm:block">Keep</span>
            </div>
          </div>

          {/* Search bar */}
          <div className={`flex-1 max-w-[720px] mx-4 ${isSearchFocused ? 'shadow-note' : ''}`}>
            <div className={`flex items-center h-12 rounded-lg transition-all ${
              isSearchFocused ? 'bg-white' : 'bg-google-gray-100'
            }`}>
              <div className="pl-4 pr-2">
                <SearchIcon className="w-5 h-5 text-google-gray-600" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setIsSearchFocused(false)}
                placeholder="Search"
                className="flex-1 h-full bg-transparent outline-none text-google-gray-800 placeholder-google-gray-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="p-2 mr-2 rounded-full hover:bg-google-gray-200"
                >
                  <CloseIcon className="w-5 h-5 text-google-gray-600" />
                </button>
              )}
            </div>
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-1">
            {/* Offline indicator */}
            {!isOnline && (
              <div className="flex items-center gap-1 px-2 py-1 bg-google-gray-100 rounded text-sm text-google-gray-600">
                <CloudOffIcon className="w-4 h-4" />
                <span className="hidden sm:inline">Offline</span>
              </div>
            )}

            {/* Pending sync indicator */}
            {pendingCount > 0 && isOnline && (
              <button
                onClick={() => sync()}
                className="flex items-center gap-1 px-2 py-1 bg-google-yellow/20 rounded text-sm text-google-gray-700"
              >
                <SyncIcon className="w-4 h-4" />
                <span className="hidden sm:inline">{pendingCount} pending</span>
              </button>
            )}

            {/* Refresh */}
            <button
              onClick={() => sync()}
              className="p-3 rounded-full hover:bg-google-gray-100 transition-colors"
              aria-label="Refresh"
            >
              <RefreshIcon className="w-5 h-5 text-google-gray-600" />
            </button>

            {/* View mode toggle */}
            <button
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              className="p-3 rounded-full hover:bg-google-gray-100 transition-colors"
              aria-label={viewMode === 'grid' ? 'List view' : 'Grid view'}
            >
              {viewMode === 'grid' ? (
                <ListViewIcon className="w-5 h-5 text-google-gray-600" />
              ) : (
                <GridViewIcon className="w-5 h-5 text-google-gray-600" />
              )}
            </button>

            {/* Settings */}
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="p-3 rounded-full hover:bg-google-gray-100 transition-colors"
              aria-label="Settings"
            >
              <SettingsIcon className="w-5 h-5 text-google-gray-600" />
            </button>

            {/* User menu */}
            <div className="relative" ref={userMenuRef}>
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className="w-10 h-10 rounded-full bg-google-blue text-white flex items-center justify-center font-medium text-lg hover:shadow-md transition-shadow ml-2"
              >
                {user?.email?.[0]?.toUpperCase() || 'U'}
              </button>

              {isUserMenuOpen && (
                <div className="absolute right-0 top-12 w-80 bg-white rounded-2xl shadow-lg border border-google-gray-200 overflow-hidden animate-scale-in">
                  <div className="p-4 text-center border-b border-google-gray-200">
                    <div className="w-16 h-16 rounded-full bg-google-blue text-white flex items-center justify-center font-medium text-2xl mx-auto mb-2">
                      {user?.email?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div className="font-medium text-google-gray-800">{user?.email}</div>
                  </div>
                  <div className="p-2">
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        setIsImportModalOpen(true);
                      }}
                      className="w-full px-4 py-2 text-left text-google-gray-700 hover:bg-google-gray-100 rounded-lg flex items-center gap-3"
                    >
                      <SettingsIcon className="w-5 h-5" />
                      Import from Google Keep
                    </button>
                    <button
                      onClick={() => {
                        logout();
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left text-google-gray-700 hover:bg-google-gray-100 rounded-lg flex items-center gap-3"
                    >
                      <PersonIcon className="w-5 h-5" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />
    </>
  );
}

