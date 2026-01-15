
import React from 'react';
import { ChevronRight, MoreHorizontal } from 'lucide-react';
import { BreadcrumbItem } from '../types';

interface BreadcrumbsProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ currentPath, onNavigate }) => {
  const parts = currentPath.split('/').filter(p => p !== '');
  
  return (
    <nav className="flex items-center text-sm font-medium">
      <button 
        onClick={() => onNavigate('')}
        className="px-2 py-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
      >
        My Storage
      </button>

      {parts.length > 3 && (
        <>
          <ChevronRight className="w-4 h-4 mx-1 text-slate-400" />
          <button className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400">
            <MoreHorizontal className="w-4 h-4" />
          </button>
        </>
      )}

      {parts.slice(-3).map((part, idx, arr) => (
        <React.Fragment key={idx}>
          <ChevronRight className="w-4 h-4 mx-1 text-slate-400" />
          <button 
            onClick={() => onNavigate(parts.slice(0, parts.length - (arr.length - 1 - idx)).join('/'))}
            className={`px-2 py-1 rounded transition-colors ${
              idx === arr.length - 1 
                ? 'text-slate-900 dark:text-white font-semibold' 
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {part}
          </button>
        </React.Fragment>
      ))}
    </nav>
  );
};
