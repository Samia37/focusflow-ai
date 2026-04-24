import React from 'react';
import { AppState, View } from '../types';
import { 
  LayoutDashboard, 
  CheckSquare, 
  Target, 
  FileText, 
  Calendar as CalendarIcon, 
  Mail, 
  Activity, 
  Mic,
  Settings,
  Newspaper,
  DollarSign,
  Flower2,
  ShieldCheck,
  Bell,
  BookOpen,
  Share2,
  AlertTriangle,
  Siren
} from 'lucide-react';

interface SidebarProps {
  currentView: View;
  onChangeView: (view: View) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView }) => {
  
  const navItems: { id: View; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'critical_alerts', label: 'Critical Alerts', icon: <AlertTriangle size={20} className="text-red-500" /> },
    { id: 'tasks', label: 'Tasks', icon: <CheckSquare size={20} /> },
    { id: 'goals', label: 'My Goals', icon: <Target size={20} /> },
    { id: 'email', label: 'Unified Inbox', icon: <Mail size={20} /> },
    { id: 'docs', label: 'Docs & Notes', icon: <FileText size={20} /> },
    { id: 'calendar', label: 'Calendar', icon: <CalendarIcon size={20} /> },
    { id: 'learning', label: 'Learning Hub', icon: <BookOpen size={20} /> },
    { id: 'finance', label: 'Finance', icon: <DollarSign size={20} /> },
    { id: 'mindfulness', label: 'Mindfulness', icon: <Flower2 size={20} /> },
    { id: 'feed', label: "Social Feed", icon: <Share2 size={20} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={20} /> },
  ];

  return (
    <div className="w-64 bg-slate-900 border-r border-slate-800 h-screen flex flex-col fixed left-0 top-0 overflow-y-auto z-50">
      {/* Logo */}
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-lg flex items-center justify-center text-white font-bold">
            F
        </div>
        <span className="text-xl font-bold text-white tracking-tight">FocusFlow</span>
      </div>

      {/* Assistant CTA */}
      <div className="px-4 mb-6">
        <button 
            onClick={() => onChangeView('assistant')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                currentView === 'assistant' 
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/20' 
                : 'bg-slate-800 text-indigo-300 hover:bg-slate-700'
            }`}
        >
            <Mic size={20} />
            <span className="font-semibold">Talk to Assistant</span>
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-1 pb-4">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onChangeView(item.id)}
            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              currentView === item.id 
                ? 'bg-slate-800 text-white border border-slate-700/50' 
                : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      {/* Bottom User Profile */}
      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center text-xs text-slate-300 relative">
                ME
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-slate-900" title="Secured"></div>
            </div>
            <div className="flex-1 overflow-hidden">
                <div className="text-sm font-medium text-white truncate">User Account</div>
                <div className="text-xs text-slate-500 truncate flex items-center gap-1">
                    <ShieldCheck size={10} className="text-green-500"/> Secured
                </div>
            </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;