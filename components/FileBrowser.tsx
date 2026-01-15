import React, { useState } from 'react';
import { 
  Folder, 
  FileText, 
  Image as ImageIcon, 
  Film, 
  Music, 
  File as FileIcon, 
  MoreVertical,
  Download,
  Star,
  CheckSquare,
  Square
} from 'lucide-react';
import { FileItem, ViewMode } from '../types';

interface FileBrowserProps {
  files: FileItem[];
  viewMode: ViewMode;
  onFolderOpen: (path: string) => void;
}

export const FileBrowser: React.FC<FileBrowserProps> = ({ files, viewMode, onFolderOpen }) => {
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{
    show: boolean;
    progress: number;
    message: string;
    sessionId?: string;
  }>({ show: false, progress: 0, message: '' });

  const getIcon = (item: FileItem) => {
    if (item.type === 'folder') return <Folder className="w-6 h-6 text-slate-400 fill-slate-400" />;
    
    const ext = item.extension?.toLowerCase();
    if (['jpg', 'png', 'gif', 'webp'].includes(ext || '')) return <ImageIcon className="w-6 h-6 text-blue-500" />;
    if (['mp4', 'mkv', 'mov'].includes(ext || '')) return <Film className="w-6 h-6 text-red-500" />;
    if (['mp3', 'wav', 'flac'].includes(ext || '')) return <Music className="w-6 h-6 text-purple-500" />;
    if (['pdf', 'doc', 'docx', 'txt'].includes(ext || '')) return <FileText className="w-6 h-6 text-blue-400" />;
    
    return <FileIcon className="w-6 h-6 text-slate-400" />;
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return '--';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let size = bytes;
    let unitIdx = 0;
    while (size >= 1024 && unitIdx < units.length - 1) {
      size /= 1024;
      unitIdx++;
    }
    return `${size.toFixed(1)} ${units[unitIdx]}`;
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '--';
    const date = new Date(dateStr);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(date);
  };

  const toggleSelect = (e: React.MouseEvent, filePath: string) => {
    e.stopPropagation();
    const newSelected = new Set(selectedFiles);
    if (newSelected.has(filePath)) {
      newSelected.delete(filePath);
    } else {
      newSelected.add(filePath);
    }
    setSelectedFiles(newSelected);
  };

  const handleItemClick = (e: React.MouseEvent, item: FileItem) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      toggleSelect(e, item.path);
    } else if (item.type === 'folder') {
      onFolderOpen(item.path);
    }
  };

  const getApiBaseUrl = () => {
    const env = import.meta.env as any;
    return env.VITE_API_BASE_URL || 'http://localhost:3001';
  };

  const handleDownload = (e: React.MouseEvent, item: FileItem) => {
    e.stopPropagation();
    if (item.type === 'file') {
      const apiBaseUrl = getApiBaseUrl();
      window.location.href = `${apiBaseUrl}/api/download?path=${encodeURIComponent(item.path)}`;
    }
  };

  const handleDownloadSelected = async () => {
    if (selectedFiles.size === 0) return;
    
    try {
      const apiBaseUrl = getApiBaseUrl();
      const filePaths = Array.from(selectedFiles);
      
      // Check total size first
      setDownloading(true);
      setDownloadProgress({ show: true, progress: 0, message: 'Checking file sizes...' });

      const sizeResponse = await fetch(`${apiBaseUrl}/api/check-size`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ paths: filePaths })
      });

      if (sizeResponse.ok) {
        const sizeInfo = await sizeResponse.json();
        
        // Show warning for large files
        if (sizeInfo.sizeInGB > 1) {
          const proceed = window.confirm(
            `Large file detected: ${sizeInfo.sizeInGB} GB\n\nThis may take a while to download. Continue?`
          );
          if (!proceed) {
            setDownloading(false);
            setDownloadProgress({ show: false, progress: 0, message: '' });
            return;
          }
        }
      }

      // Start compression
      setDownloadProgress({ show: true, progress: 0, message: 'Starting compression...' });
      
      const prepareResponse = await fetch(`${apiBaseUrl}/api/prepare-download`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ paths: filePaths })
      });

      if (!prepareResponse.ok) {
        throw new Error('Failed to start compression');
      }

      const { sessionId } = await prepareResponse.json();

      // Poll progress until ready
      let isReady = false;
      let progressAttempts = 0;
      const maxAttempts = 1800; // 30 minutes with 1 second poll = 1800 seconds

      while (!isReady && progressAttempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second

        const progressResponse = await fetch(`${apiBaseUrl}/api/download-progress/${sessionId}`);
        if (!progressResponse.ok) continue;

        const progressData = await progressResponse.json();
        
        setDownloadProgress({
          show: true,
          progress: progressData.progress,
          message: progressData.message,
          sessionId
        });

        if (progressData.status === 'ready') {
          isReady = true;
        } else if (progressData.status === 'error') {
          throw new Error(`Compression error: ${progressData.message}`);
        }

        progressAttempts++;
      }

      if (!isReady) {
        throw new Error('Compression timeout');
      }

      // Download the ZIP file
      setDownloadProgress({ show: true, progress: 100, message: 'Downloading...' });
      
      const downloadUrl = `${apiBaseUrl}/api/download/${sessionId}`;
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = 'files.zip';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Cleanup
      setSelectedFiles(new Set());
      setDownloading(false);
      setTimeout(() => {
        setDownloadProgress({ show: false, progress: 0, message: '' });
      }, 2000);
    } catch (error) {
      console.error('Download failed:', error);
      setDownloadProgress({ 
        show: true, 
        progress: 0, 
        message: `Error: ${error instanceof Error ? error.message : 'Unknown error'}` 
      });
      setDownloading(false);
      setTimeout(() => {
        setDownloadProgress({ show: false, progress: 0, message: '' });
      }, 3000);
    }
  };

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
        <Folder className="w-16 h-16 mb-4 opacity-20" />
        <p className="text-lg">No files or folders found</p>
      </div>
    );
  }

  return (
    <>
      {/* Download Progress Modal */}
      {downloadProgress.show && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-8 max-w-md w-full shadow-2xl">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
              Preparing Download
            </h3>
            
            {/* Progress Bar */}
            <div className="mb-4">
              <div className="w-full h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-600 transition-all duration-300 ease-out"
                  style={{ width: `${downloadProgress.progress}%` }}
                />
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 text-center">
                {downloadProgress.progress}%
              </p>
            </div>

            {/* Message */}
            <p className="text-sm text-slate-600 dark:text-slate-300 text-center mb-4">
              {downloadProgress.message}
            </p>

            {/* Status Indicator */}
            {downloadProgress.progress < 100 && (
              <div className="flex justify-center gap-1">
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-blue-600 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            )}
          </div>
        </div>
      )}

      {selectedFiles.size > 0 && (
        <div className="mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg flex items-center justify-between">
          <span className="text-sm font-medium text-blue-900 dark:text-blue-200">
            {selectedFiles.size} file{selectedFiles.size > 1 ? 's' : ''} selected
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setSelectedFiles(new Set())}
              className="px-3 py-1.5 text-sm rounded-lg border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-800/50 transition-colors"
            >
              Clear
            </button>
            <button
              onClick={handleDownloadSelected}
              disabled={downloading}
              className="px-3 py-1.5 text-sm rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download as ZIP
            </button>
          </div>
        </div>
      )}

      {viewMode === ViewMode.LIST && (
        <div className="w-full">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-3 px-4 w-10 font-medium"></th>
                <th className="py-3 px-4 font-medium">Name</th>
                <th className="py-3 px-4 font-medium hidden md:table-cell">Last Modified</th>
                <th className="py-3 px-4 font-medium hidden sm:table-cell">Size</th>
                <th className="py-3 px-4 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {files.map((file, idx) => {
                const isSelected = selectedFiles.has(file.path);
                return (
                  <tr 
                    key={idx}
                    onClick={(e) => handleItemClick(e, file)}
                    className={`group border-b border-slate-50 dark:border-slate-800/50 cursor-pointer transition-colors ${
                      isSelected 
                        ? 'bg-blue-100 dark:bg-blue-900/30 hover:bg-blue-150 dark:hover:bg-blue-900/40' 
                        : 'hover:bg-blue-50/50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <td className="py-3 px-4">
                      <button
                        onClick={(e) => toggleSelect(e, file.path)}
                        className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-5 h-5 text-blue-600" />
                        ) : (
                          <Square className="w-5 h-5 text-slate-400" />
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        {getIcon(file)}
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate max-w-[200px] sm:max-w-xs">
                          {file.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-500 dark:text-slate-400 hidden md:table-cell">
                      {formatDate(file.lastModified)}
                    </td>
                    <td className="py-3 px-4 text-sm text-slate-500 dark:text-slate-400 hidden sm:table-cell">
                      {file.type === 'file' ? formatSize(file.size) : '--'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {file.type === 'file' && (
                          <button 
                            onClick={(e) => handleDownload(e, file)}
                            className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full text-slate-500 hover:text-blue-600 transition-colors"
                            title="Download file"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        )}
                        <button className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full text-slate-500">
                          <Star className="w-4 h-4" />
                        </button>
                        <button className="p-1.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full text-slate-500">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {viewMode === ViewMode.GRID && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {files.map((file, idx) => {
            const isSelected = selectedFiles.has(file.path);
            return (
              <div 
                key={idx}
                onClick={(e) => handleItemClick(e, file)}
                className={`group p-4 rounded-xl hover:shadow-md transition-all cursor-pointer flex flex-col items-center text-center gap-3 relative ${
                  isSelected
                    ? 'bg-blue-100 dark:bg-blue-900/30 border-2 border-blue-600 dark:border-blue-500'
                    : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700'
                }`}
              >
                <div className="absolute top-2 left-2">
                  <button
                    onClick={(e) => toggleSelect(e, file.path)}
                    className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    {isSelected ? (
                      <CheckSquare className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </button>
                </div>
                <div className="w-16 h-16 flex items-center justify-center bg-slate-50 dark:bg-slate-700 rounded-lg group-hover:scale-105 transition-transform">
                   {React.cloneElement(getIcon(file) as React.ReactElement, { className: 'w-10 h-10' })}
                </div>
                <div className="w-full">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-200 truncate w-full" title={file.name}>
                    {file.name}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1 uppercase font-semibold">
                    {file.type === 'folder' ? 'Folder' : `${file.extension} • ${formatSize(file.size)}`}
                  </p>
                </div>
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                   {file.type === 'file' && (
                     <button 
                       onClick={(e) => handleDownload(e, file)}
                       className="p-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded shadow-sm hover:text-blue-600 hover:border-blue-400 transition-colors"
                       title="Download file"
                     >
                        <Download className="w-3.5 h-3.5" />
                     </button>
                   )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};
