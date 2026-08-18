import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../services/api';
import { 
  Bell, 
  Search, 
  LogOut, 
  User, 
  Check, 
  Trash2, 
  Sparkles, 
  Layers, 
  CheckCircle2, 
  MessageSquare,
  UserPlus
} from 'lucide-react';

export const Navbar = ({ currentProject, onSearch, searchQuery }) => {
  const { user, logout } = useAuth();
  const { liveNotifications, unreadCount, setUnreadCount } = useSocket();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Close popovers on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoadingNotifs(true);
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoadingNotifs(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, [liveNotifications]);

  const markAllAsRead = async () => {
    try {
      await api.put('/notifications/all/read');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="h-16 border-b border-slate-800/80 bg-[#0B0F17]/90 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
      {/* Left side: Project name or breadcrumb */}
      <div className="flex items-center space-x-4">
        {currentProject ? (
          <div className="flex items-center space-x-3">
            <div 
              className="w-3.5 h-3.5 rounded-full ring-4 ring-opacity-20"
              style={{ 
                backgroundColor: currentProject.color || '#6366f1',
                boxShadow: `0 0 12px ${currentProject.color || '#6366f1'}`
              }}
            />
            <h1 className="text-lg font-bold text-slate-100 tracking-tight flex items-center gap-2">
              {currentProject.name}
            </h1>
            <span className="hidden sm:inline-block px-2.5 py-0.5 text-xs font-semibold rounded-full bg-slate-800 text-slate-300 border border-slate-700">
              {currentProject.members?.length || 1} members
            </span>
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            <Layers className="w-5 h-5 text-indigo-400" />
            <span className="text-base font-bold text-slate-200">Workspace Dashboard</span>
          </div>
        )}
      </div>

      {/* Center: Search input */}
      <div className="hidden md:flex items-center flex-1 max-w-md mx-8">
        <div className="relative w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks, tags, or assignees..."
            value={searchQuery || ''}
            onChange={(e) => onSearch && onSearch(e.target.value)}
            className="w-full bg-slate-900/90 border border-slate-700/80 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
          />
        </div>
      </div>

      {/* Right side: Project Members, Notification bell & User Menu */}
      <div className="flex items-center space-x-4">
        {/* Project members avatars stack */}
        {currentProject && currentProject.members && (
          <div className="hidden sm:flex items-center -space-x-2 mr-2">
            {currentProject.members.slice(0, 4).map((member) => (
              <img
                key={member.id}
                src={member.user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${member.user?.name}`}
                alt={member.user?.name}
                title={`${member.user?.name} (${member.role})`}
                className="w-8 h-8 rounded-full border-2 border-[#0B0F17] object-cover ring-1 ring-slate-700/50"
              />
            ))}
            {currentProject.members.length > 4 && (
              <div className="w-8 h-8 rounded-full bg-slate-800 border-2 border-[#0B0F17] text-xs font-semibold text-slate-300 flex items-center justify-center">
                +{currentProject.members.length - 4}
              </div>
            )}
          </div>
        )}

        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              if (!showNotifications) fetchNotifications();
            }}
            className="relative p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 transition-colors"
            title="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-rose-500 text-[10px] font-bold text-white rounded-full flex items-center justify-center animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-3 w-84 sm:w-96 glass-dropdown rounded-2xl shadow-2xl border border-slate-800 py-3 z-50 animate-fade-in">
              <div className="flex items-center justify-between px-4 pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-2">
                  <span className="font-semibold text-sm text-slate-200">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 text-xs bg-indigo-500/20 text-indigo-400 rounded-full font-medium">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center space-x-1"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/60">
                {loadingNotifs ? (
                  <div className="py-8 text-center text-xs text-slate-500">Loading notifications...</div>
                ) : notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500 flex flex-col items-center">
                    <CheckCircle2 className="w-8 h-8 text-slate-600 mb-2" />
                    All caught up! No new notifications.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-3.5 transition-colors hover:bg-slate-800/40 flex items-start space-x-3 ${
                        !n.isRead ? 'bg-indigo-950/20' : ''
                      }`}
                    >
                      <div className={`mt-0.5 p-1.5 rounded-lg shrink-0 ${
                        n.type === 'TASK_ASSIGNED' ? 'bg-emerald-500/20 text-emerald-400' :
                        n.type === 'COMMENT_ADDED' ? 'bg-sky-500/20 text-sky-400' : 'bg-purple-500/20 text-purple-400'
                      }`}>
                        {n.type === 'COMMENT_ADDED' ? <MessageSquare className="w-3.5 h-3.5" /> :
                         n.type === 'PROJECT_INVITE' ? <UserPlus className="w-3.5 h-3.5" /> :
                         <CheckCircle2 className="w-3.5 h-3.5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-semibold text-slate-200 truncate">{n.title}</p>
                          <span className="text-[10px] text-slate-500">
                            {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center space-x-3 p-1.5 rounded-xl hover:bg-slate-800/80 transition-colors"
          >
            <img
              src={user?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user?.name}`}
              alt={user?.name}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-indigo-500/40"
            />
            <div className="hidden lg:block text-left">
              <p className="text-xs font-semibold text-slate-200">{user?.name}</p>
              <p className="text-[10px] text-slate-400 truncate max-w-[100px]">{user?.email}</p>
            </div>
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-3 w-56 glass-dropdown rounded-2xl shadow-2xl border border-slate-800 py-2 z-50 animate-fade-in">
              <div className="px-4 py-2 border-b border-slate-800">
                <p className="text-xs font-bold text-slate-100">{user?.name}</p>
                <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
              </div>

              <div className="py-1">
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    logout();
                  }}
                  className="w-full px-4 py-2 text-xs font-medium text-rose-400 hover:bg-rose-500/10 flex items-center space-x-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
