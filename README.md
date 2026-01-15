
# LocalDrive - Personal File Manager

A Google Drive clone that serves files directly from your computer's local folder. Tambahkan file ke folder storage dan akan langsung muncul di aplikasi!

## Quick Start

### 1. Prerequisites
- Node.js installed on your machine

### 2. Setup (Easy!)
```bash
# Install dependencies
npm install

# Create storage folder (or use existing)
mkdir -p ./storage

# Jalankan frontend & backend bersamaan:
npm run dev:all
```

Akses aplikasi di: **http://localhost:3000**

### 3. Menambah File
1. Letakkan file/folder di direktori `./storage` 
2. File akan **otomatis muncul** di aplikasi
3. Tidak perlu restart aplikasi!

---

## Manual Setup (Jika perlu)

### Frontend saja:
```bash
npm run dev
# Akses di http://localhost:3000
```

### Backend saja:
```bash
# Set storage path dan jalankan backend
STORAGE_PATH="/path/to/your/storage" npm run dev:backend
# API tersedia di http://localhost:3001
```

---

## Struktur Project

```
├── server.js              # Backend Express API
├── App.tsx               # Frontend React app
├── components/           # React components
├── storage/              # Folder tempat file Anda (create manual)
├── vite.config.ts        # Vite config dengan proxy
├── .env                  # Environment variables
└── package.json
```

---

## Features
- ✅ **Real-time File Sync** - File muncul otomatis tanpa refresh
- ✅ **Zero Database** - Semua data dari filesystem
- ✅ **Security** - Path traversal protection
- ✅ **Dark/Light Mode** - Full theme support
- ✅ **Search & Navigation** - Instant filtering
- ✅ **Folder Navigation** - Buka folder dengan mudah
- ✅ **Download Files** - Download file langsung

---

## Environment Variables

File `.env` sudah ada dengan:
```env
GEMINI_API_KEY=your_key_here (optional)
VITE_API_BASE_URL=http://localhost:3001
```

---

## Troubleshooting

**Error: Cannot find module 'express'?**
```bash
npm install
```

**Port 3000 atau 3001 sudah terpakai?**
```bash
# Ubah port di vite.config.ts untuk frontend
# Ubah PORT environment variable untuk backend
PORT=3002 npm run dev:backend
```

**File tidak muncul?**
- Pastikan folder `./storage` ada dan berisi file
- Cek console browser untuk error
- Pastikan backend berjalan (http://localhost:3001/api/files)

