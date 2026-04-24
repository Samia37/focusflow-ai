import React, { useState } from 'react';
import { Search, Mic, Bell, Sun, Moon } from 'lucide-react';
import { View } from '../types';

interface HeaderProps {
  currentView: View;
  onSearch: (query: string) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

const Header: React.FC<HeaderProps> = ({ currentView, onSearch, theme, toggleTheme }) => {
  const [query, setQuery] = useState('');
  const [isListening, setIsListening] = useState(false);

  const handleMicClick = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser. Please use Chrome.');
      return;
    }

    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    
    recognition.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
      onSearch(transcript);
    };

    recognition.start();
  };

  const getBreadcrumb = () => {
      // capitalize first letter
      return currentView.charAt(0).toUpperCase() + currentView.slice(1);
  };

  return (
    <header className="flex items-center justify-between mb-8 sticky top-0 z-20 bg-white/80 dark:bg-slate-950/80 backdrop-blur-md py-4 border-b border-slate-200 dark:border-slate-800 transition-colors duration-300">
      {/* Breadcrumb */}
      <div className="hidden md:block text-sm font-medium text-slate-500 dark:text-slate-400">
        FocusFlow <span className="mx-2 text-slate-300 dark:text-slate-600">/</span> <span className="text-slate-900 dark:text-slate-200">{getBreadcrumb()}</span>
      </div>

      {/* Search Bar */}
      <div className="flex-1 max-w-2xl md:mx-12 relative group">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search size={16} className="text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => {
              setQuery(e.target.value);
              onSearch(e.target.value);
          }}
          placeholder="Search tasks, docs, or type a command..."
          className="block w-full pl-10 pr-10 py-2.5 bg-slate-100 dark:bg-slate-900 border border-transparent dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500/50 transition-all shadow-sm"
        />
        <button
            onClick={handleMicClick}
            className={`absolute inset-y-0 right-0 px-3 flex items-center cursor-pointer transition-colors ${isListening ? 'text-red-500' : 'text-slate-400 hover:text-indigo-500'}`}
            title="Voice Search"
        >
            <Mic size={18} className={isListening ? 'animate-pulse' : ''} />
        </button>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        <button 
            onClick={toggleTheme}
            className="p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            title="Toggle Theme"
        >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        <button className="relative p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
            <Bell size={20} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white dark:border-slate-950"></span>
        </button>
         <button className="p-0.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 ml-2 hover:border-slate-300 dark:hover:border-slate-500 transition-colors">
             <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-xs font-bold text-white shadow-md">
                 ME
             </div>
         </button>
      </div>
    </header>
  );
};

export default Header;