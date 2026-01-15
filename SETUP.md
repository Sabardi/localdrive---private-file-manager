# LocalDrive - Setup & Usage Guide

## ✅ Project Berhasil Direwrite!

Aplikasi sekarang dapat **membaca file langsung dari folder storage** tanpa perlu mock data.

---

## 🚀 Quick Start (3 langkah)

### 1. Install Dependencies
```bash
npm install
```

### 2. Jalankan Frontend + Backend
```bash
npm run dev:all
```

### 3. Buka Browser
```
http://localhost:3002
```

**Folder storage akan otomatis terbaca di aplikasi!**

---

## 📁 Menambah File

### Cara 1: Drag & Drop ke folder (paling mudah)
1. Buka folder `./storage` di file explorer
2. Drag file/folder ke sana
3. File akan **langsung muncul** di aplikasi (refresh otomatis ~1 detik)

### Cara 2: Terminal
```bash
# Copy file ke storage
cp /path/to/file.pdf ./storage/

# Atau buat folder
mkdir ./storage/My\ Project
```

### Cara 3: Gunakan Aplikasi (Future)
Fitur upload akan ditambahkan di masa depan.

---

## 🎯 Commands

### Frontend & Backend Bersamaan
```bash
npm run dev:all
# Buka: http://localhost:3002 atau 3003 (jika port conflict)
```

### Frontend Saja (Untuk debugging)
```bash
npm run dev
# Akses: http://localhost:3000 atau 3002
```

### Backend Saja
```bash
npm run dev:backend
# API di: http://localhost:3001/api/files
```

### Production Build
```bash
npm run build
npm run preview
```

---

## ⚙️ Konfigurasi

### Ubah Storage Path
Edit `.env`:
```env
VITE_API_BASE_URL=http://localhost:3001
```

Atau jalankan dengan env variable:
```bash
STORAGE_PATH="/path/to/my/files" npm run dev:backend
```

### Ubah Port
**Frontend** - Edit `vite.config.ts`:
```typescript
server: {
  port: 3000,  // Ubah ke port lain
}
```

**Backend** - Jalankan dengan:
```bash
PORT=4000 npm run dev:backend
```

---

## 🔍 API Reference

### GET /api/files
Dapatkan list file di folder tertentu

**Request:**
```
GET http://localhost:3001/api/files?path=my-folder
```

**Response:**
```json
[
  {
    "name": "document.pdf",
    "path": "my-folder/document.pdf",
    "type": "file",
    "size": 2048576,
    "lastModified": "2024-01-15T10:30:00Z",
    "extension": "pdf"
  },
  {
    "name": "subfolder",
    "path": "my-folder/subfolder",
    "type": "folder",
    "lastModified": "2024-01-15T10:30:00Z"
  }
]
```

### GET /api/download
Download file

**Request:**
```
GET http://localhost:3001/api/download?path=document.pdf
```

---

## 🛡️ Security

- ✅ **Path Traversal Protection** - Tidak bisa akses di luar folder storage
- ✅ **CORS Enabled** - Frontend dapat berkomunikasi dengan backend
- ✅ **Hidden Files Filtered** - File yang dimulai dengan `.` tidak ditampilkan

---

## 🐛 Troubleshooting

### Port sudah terpakai?
```bash
# Cek proses yang menggunakan port
lsof -i :3000
lsof -i :3001

# Kill proses (gunakan PID)
kill -9 <PID>
```

### File tidak muncul?
1. Pastikan folder `./storage` ada
2. Refresh browser (Ctrl+R atau Cmd+R)
3. Cek Network tab di DevTools
4. Pastikan backend berjalan: `http://localhost:3001/api/files`

### Backend error "Cannot find module"?
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### CORS Error?
Backend sudah punya CORS enabled. Jika masih error:
1. Pastikan backend berjalan
2. Cek Environment variable `VITE_API_BASE_URL`
3. Check browser console untuk URL yang dipanggil

---

## 📝 File Structure

```
localdrive---private-file-manager/
├── src/
│   ├── App.tsx              # Main app (sekarang terhubung ke API!)
│   ├── index.tsx            # React entry
│   ├── types.ts             # TypeScript types
│   └── components/          
│       ├── FileBrowser.tsx   # File list display
│       ├── Sidebar.tsx       # Navigation sidebar
│       └── Breadcrumbs.tsx   # Path navigation
├── server.js                # Backend API (Express)
├── storage/                 # 📁 FOLDER INI AKAN DITAMPILKAN DI APP
│   ├── My Documents/
│   ├── My Photos/
│   └── README.txt
├── .env                     # Environment variables
├── vite.config.ts           # Vite config
├── tsconfig.json            # TypeScript config
├── package.json             # Dependencies
└── README.md                # Usage guide
```

---

## 🎨 Features

- ✅ Real-time file sync (tanpa polling, refresh otomatis)
- ✅ Dark/Light mode toggle
- ✅ Grid & List view
- ✅ Search functionality
- ✅ Folder navigation
- ✅ File download
- ✅ Responsive design
- ✅ Path traversal protection

---

## 🔮 Future Improvements

- [ ] File upload functionality
- [ ] File preview (images, PDFs, etc)
- [ ] File deletion
- [ ] File rename
- [ ] Favorites/Starred files
- [ ] Recent files
- [ ] File sharing links
- [ ] Authentication
- [ ] Multi-user support

---

## 📞 Support

Jika ada error atau pertanyaan:
1. Cek bagian **Troubleshooting** di atas
2. Cek console browser (F12 → Console)
3. Cek terminal output
4. Pastikan semua dependencies ter-install

---

## 📄 License

Free to use and modify!
