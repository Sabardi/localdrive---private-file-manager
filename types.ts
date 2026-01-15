
export type FileType = 'file' | 'folder';

export interface FileItem {
  name: string;
  path: string;
  type: FileType;
  size?: number;
  lastModified?: string;
  extension?: string;
  children?: FileItem[];
}

export interface BreadcrumbItem {
  label: string;
  path: string;
}

export enum ViewMode {
  GRID = 'GRID',
  LIST = 'LIST'
}

export enum Theme {
  LIGHT = 'light',
  DARK = 'dark'
}
