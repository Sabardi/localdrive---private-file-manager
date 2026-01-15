
import React from 'react';
import { 
  HardDrive, 
  Clock, 
  Star, 
  Trash2, 
  Cloud,
  Share2,
  Settings
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  currentPath: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, currentPath }) => {
  const menuItems = [
    { icon: <HardDrive className="w-5 h-5" />, label: 'My Storage', active: true },
    { icon: <Clock className="w-5 h-5" />, label: 'Recent', active: false },
    { icon: <Star className="w-5 h-5" />, label: 'Starred', active: false },
    { icon: <Share2 className="w-5 h-5" />, label: 'Shared with me', active: false },
    { icon: <Trash2 className="w-5 h-5" />, label: 'Trash', active: false },
  ];

  if (!isOpen) return null;

  return (
    <aside className="w-64 border-r border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 hidden md:flex flex-col gap-6">
      <nav className="flex flex-col gap-1">
        {menuItems.map((item, idx) => (
          <button
            key={idx}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-full transition-colors text-sm font-medium ${
              item.active 
                ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400' 
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-4">
        <div className="px-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2 font-medium">
            <span>Storage</span>
            <span>75% used</span>
          </div>
          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-blue-600 w-3/4"></div>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">12.5 GB of 15 GB used</p>
        </div>

        <button className="flex items-center gap-3 px-4 py-2.5 rounded-full text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium transition-colors">
          <Settings className="w-5 h-5" />
          Settings
        </button>
      </div>
    </aside>
  );
};
