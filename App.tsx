
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Folder, 
  Search, 
  Grid, 
  List, 
  Sun, 
  Moon, 
  Download, 
  ChevronRight, 
  Clock, 
  Star, 
  Trash2, 
  Info,
  Menu,
  X,
  FileText,
  Settings,
  HardDrive
} from 'lucide-react';
import { FileItem, ViewMode, Theme } from './types';
import { FileBrowser } from './components/FileBrowser';
import { Sidebar } from './components/Sidebar';
import { Breadcrumbs } from './components/Breadcrumbs';

const App: React.FC = () => {
  const [theme, setTheme] = useState<Theme>(Theme.LIGHT);
  const [viewMode, setViewMode] = useState<ViewMode>(ViewMode.LIST);
  const [currentPath, setCurrentPath] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Apply theme to document
  useEffect(() => {
    if (theme === Theme.DARK) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('bg-slate-900', 'text-slate-100');
      document.body.classList.remove('bg-slate-50', 'text-slate-900');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('bg-slate-900', 'text-slate-100');
      document.body.classList.add('bg-slate-50', 'text-slate-900');
    }
  }, [theme]);

  // Fetch files from backend API
  useEffect(() => {
    const fetchFiles = async () => {
      setLoading(true);
      try {
        const env = import.meta.env as any;
        const apiBaseUrl = env.VITE_API_BASE_URL || 'http://localhost:3001';
        const response = await fetch(`${apiBaseUrl}/api/files?path=${encodeURIComponent(currentPath)}`);
        
        if (!response.ok) {
          throw new Error(`Failed to fetch files: ${response.status}`);
        }
        
        const data: FileItem[] = await response.json();
        setFiles(data);
      } catch (error) {
        console.error("Failed to fetch files", error);
        setFiles([]);
      } finally {
        setLoading(false);
      }
    };

    fetchFiles();
  }, [currentPath]);

  const toggleTheme = () => {
    setTheme(prev => prev === Theme.LIGHT ? Theme.DARK : Theme.LIGHT);
  };

  const filteredFiles = useMemo(() => {
    return files.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [files, searchQuery]);

  return (
    <div className={`min-h-screen flex flex-col ${theme === Theme.DARK ? 'dark' : ''}`}>
      {/* Header */}
      <header className="h-16 border-b border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center px-4 sticky top-0 z-50">
        <div className="flex items-center gap-4 flex-1">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded flex items-center justify-center text-white font-bold">L</div>
            <span className="text-xl font-semibold hidden sm:inline">LocalDrive</span>
          </div>
          
          <div className="max-w-2xl flex-1 mx-4">
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-slate-400 group-focus-within:text-blue-500 transition-colors" />
              </div>
              <input
                type="text"
                className="block w-full pl-10 pr-3 py-2 border-0 bg-slate-100 dark:bg-slate-700 rounded-lg focus:bg-white dark:focus:bg-slate-600 focus:ring-2 focus:ring-blue-500 transition-all outline-none text-sm sm:text-base"
                placeholder="Search in drive..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={toggleTheme}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors"
          >
            {theme === Theme.LIGHT ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </button>
          <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold overflow-hidden cursor-pointer">
            <img src="https://picsum.photos/32/32" alt="User" />
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar isOpen={isSidebarOpen} currentPath={currentPath} />

        {/* Main Content Area */}
        <main className="flex-1 flex flex-col overflow-hidden bg-white dark:bg-slate-900">
          {/* Toolbar */}
          <div className="h-14 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between px-6">
            <Breadcrumbs currentPath={currentPath} onNavigate={setCurrentPath} />
            
            <div className="flex items-center gap-2">
              <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button 
                  onClick={() => setViewMode(ViewMode.LIST)}
                  className={`p-1.5 rounded-md transition-all ${viewMode === ViewMode.LIST ? 'bg-white dark:bg-slate-600 shadow-sm text-blue-600' : 'text-slate-500'}`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => setViewMode(ViewMode.GRID)}
                  className={`p-1.5 rounded-md transition-all ${viewMode === ViewMode.GRID ? 'bg-white dark:bg-slate-600 shadow-sm text-blue-600' : 'text-slate-500'}`}
                >
                  <Grid className="w-4 h-4" />
                </button>
              </div>
              <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-500">
                <Info className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* File Explorer */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-400">
                <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <p>Loading your files...</p>
              </div>
            ) : (
              <FileBrowser 
                files={filteredFiles} 
                viewMode={viewMode} 
                onFolderOpen={(path) => setCurrentPath(path)} 
              />
            )}
          </div>
        </main>
      </div>
      
      {/* Upload Placeholder (Architecturally ready) */}
      <div className="fixed bottom-8 right-8 z-50">
        <button className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full shadow-lg hover:shadow-xl transition-all group">
          <div className="w-6 h-6 flex items-center justify-center text-blue-600 font-bold group-hover:scale-110 transition-transform">
            <svg viewBox="0 0 24 24" className="w-6 h-6 fill-current">
              <path d="M11 11V5h2v6h6v2h-6v6h-2v-6H5v-2z" />
            </svg>
          </div>
          <span className="font-medium">New</span>
        </button>
      </div>
    </div>
  );
};

export default App;
