
/**
 * LOCALDRIVE BACKEND SERVER (Node.js + Express)
 * 
 * Instructions:
 * 1. Install dependencies: npm install express cors
 * 2. Set your storage directory below.
 * 3. Run: node server.js
 */

import express from 'express';
import fs from 'fs';
import path from 'path';
import cors from 'cors';
import archiver from 'archiver';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import os from 'os';
import { v4 as uuidv4 } from 'uuid';

const app = express();
const PORT = process.env.PORT || 3001;

// --- CONFIGURATION ---
// Change this to the folder you want to share
const STORAGE_ROOT = path.resolve(process.env.STORAGE_PATH || './storage');

// Timeout untuk large file downloads (30 minutes)
const REQUEST_TIMEOUT = 30 * 60 * 1000; // 30 minutes

// Compression level: 0 = no compression (faster), 9 = max compression (slower)
// Set to 0 untuk large files (lebih cepat)
const COMPRESSION_LEVEL = parseInt(process.env.COMPRESSION || '0');

// Temp directory untuk ZIP files
const TEMP_DIR = path.join(os.tmpdir(), 'localdrive-zips');

// Store active download sessions
const downloadSessions = new Map();

// Create directory if it doesn't exist for demo purposes
if (!fs.existsSync(STORAGE_ROOT)) {
  fs.mkdirSync(STORAGE_ROOT, { recursive: true });
}

// Create temp directory untuk ZIP files
if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increase JSON payload limit

// Set timeout untuk all requests
app.use((req, res, next) => {
  req.setTimeout(REQUEST_TIMEOUT);
  res.setTimeout(REQUEST_TIMEOUT);
  next();
});

/**
 * SECURITY MIDDLEWARE: Path Traversal Protection
 * Ensures the requested path is always inside STORAGE_ROOT
 */
const validatePath = (reqPath) => {
  const absolutePath = path.resolve(STORAGE_ROOT, reqPath || '');
  if (!absolutePath.startsWith(STORAGE_ROOT)) {
    throw new Error('Access Denied: Path outside storage scope.');
  }
  return absolutePath;
};

/**
 * API: GET /api/files
 * Returns list of files and folders in the specified path
 */
app.get('/api/files', (req, res) => {
  try {
    const relativePath = req.query.path || '';
    const targetPath = validatePath(relativePath);

    const items = fs.readdirSync(targetPath, { withFileTypes: true });
    
    const result = items
      .filter(item => !item.name.startsWith('.')) // Hide hidden files
      .map(item => {
        const stats = fs.statSync(path.join(targetPath, item.name));
        return {
          name: item.name,
          path: path.join(relativePath, item.name).replace(/\\/g, '/'),
          type: item.isDirectory() ? 'folder' : 'file',
          size: item.isFile() ? stats.size : undefined,
          lastModified: stats.mtime,
          extension: item.isFile() ? path.extname(item.name).slice(1) : undefined
        };
      });

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(403).json({ error: error.message });
  }
});

/**
 * API: GET /api/download
 * Downloads a specific file
 */
app.get('/api/download', (req, res) => {
  try {
    const filePath = req.query.path;
    if (!filePath) return res.status(400).send('Path is required');

    const targetPath = validatePath(filePath);
    
    if (!fs.existsSync(targetPath) || fs.lstatSync(targetPath).isDirectory()) {
      return res.status(404).send('File not found');
    }

    res.download(targetPath);
  } catch (error) {
    res.status(403).send(error.message);
  }
});

/**
 * API: POST /api/check-size
 * Check total size sebelum download
 */
app.post('/api/check-size', (req, res) => {
  try {
    const { paths } = req.body;
    if (!paths || !Array.isArray(paths)) {
      return res.status(400).json({ error: 'paths array is required' });
    }

    let totalSize = 0;
    let fileCount = 0;

    for (const filePath of paths) {
      try {
        const validatedPath = validatePath(filePath);
        if (fs.existsSync(validatedPath)) {
          const stats = fs.lstatSync(validatedPath);
          if (stats.isFile()) {
            totalSize += stats.size;
            fileCount++;
          }
        }
      } catch (err) {
        console.error(`Error checking path ${filePath}:`, err);
      }
    }

    const sizeInMB = (totalSize / 1024 / 1024).toFixed(2);
    const sizeInGB = (totalSize / 1024 / 1024 / 1024).toFixed(2);

    res.json({
      totalSize,
      sizeInMB: parseFloat(sizeInMB),
      sizeInGB: parseFloat(sizeInGB),
      fileCount,
      warning: totalSize > 1024 * 1024 * 1024 ? `Large file: ${sizeInGB} GB` : null
    });
  } catch (error) {
    console.error('Error checking size:', error);
    res.status(403).json({ error: error.message });
  }
});

/**
 * API: POST /api/prepare-download
 * Start compression process dan return session ID
 * Frontend dapat polling progress via session ID
 */
app.post('/api/prepare-download', (req, res) => {
  try {
    const { paths } = req.body;
    if (!paths || !Array.isArray(paths) || paths.length === 0) {
      return res.status(400).json({ error: 'paths array is required' });
    }

    // Validate all paths
    const validatedPaths = paths.map(p => validatePath(p));

    // Create session
    const sessionId = uuidv4();
    const zipPath = path.join(TEMP_DIR, `${sessionId}.zip`);

    // Store session
    const session = {
      sessionId,
      zipPath,
      status: 'preparing', // preparing, ready, error
      progress: 0,
      totalSize: 0,
      processedSize: 0,
      fileCount: 0,
      createdAt: Date.now()
    };

    downloadSessions.set(sessionId, session);

    // Calculate total size
    let totalSize = 0;
    const filesToAdd = [];

    for (const filePath of validatedPaths) {
      if (fs.existsSync(filePath)) {
        const stats = fs.lstatSync(filePath);
        if (stats.isFile()) {
          totalSize += stats.size;
          filesToAdd.push({ path: filePath, name: path.basename(filePath), size: stats.size });
        }
      }
    }

    session.totalSize = totalSize;
    session.fileCount = filesToAdd.length;

    // Start compression in background
    setImmediate(() => {
      compressFiles(sessionId, filesToAdd, session, zipPath);
    });

    res.json({ sessionId, totalSize, fileCount: filesToAdd.length });
  } catch (error) {
    console.error('Error preparing download:', error);
    res.status(403).json({ error: error.message });
  }
});

/**
 * API: GET /api/download-progress/:sessionId
 * Get progress of ongoing compression
 */
app.get('/api/download-progress/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const session = downloadSessions.get(sessionId);

  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  res.json({
    sessionId,
    status: session.status,
    progress: session.progress,
    totalSize: session.totalSize,
    processedSize: session.processedSize,
    fileCount: session.fileCount,
    message: getProgressMessage(session)
  });
});

/**
 * API: GET /api/download/:sessionId
 * Download the ready ZIP file
 */
app.get('/api/download/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const session = downloadSessions.get(sessionId);

  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }

  if (session.status !== 'ready') {
    return res.status(400).json({ error: `Compression still ${session.status}`, progress: session.progress });
  }

  const zipPath = session.zipPath;
  if (!fs.existsSync(zipPath)) {
    return res.status(404).json({ error: 'ZIP file not found' });
  }

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="files.zip"');
  
  const fileStream = fs.createReadStream(zipPath);
  fileStream.pipe(res);

  fileStream.on('end', () => {
    // Cleanup after download completes
    setImmediate(() => {
      try {
        fs.unlinkSync(zipPath);
        downloadSessions.delete(sessionId);
      } catch (err) {
        console.error('Error cleaning up session:', err);
      }
    });
  });

  fileStream.on('error', (err) => {
    console.error('Stream error:', err);
    res.status(500).json({ error: 'Failed to read ZIP file' });
  });
});

/**
 * Helper: Compress files dengan progress tracking
 */
function compressFiles(sessionId, filesToAdd, session, zipPath) {
  try {
    const archive = archiver('zip', {
      zlib: { level: COMPRESSION_LEVEL }
    });

    const output = fs.createWriteStream(zipPath);

    output.on('close', () => {
      session.status = 'ready';
      session.progress = 100;
      console.log(`[INFO] ZIP ready: ${sessionId} (${(session.totalSize / 1024 / 1024).toFixed(2)} MB)`);
    });

    output.on('error', (err) => {
      session.status = 'error';
      session.error = err.message;
      console.error(`[ERROR] Output stream error for ${sessionId}:`, err);
    });

    archive.on('data', (data) => {
      session.processedSize += data.length;
      session.progress = Math.min(Math.round((session.processedSize / session.totalSize) * 95), 95);
    });

    archive.on('error', (err) => {
      session.status = 'error';
      session.error = err.message;
      console.error(`[ERROR] Archive error for ${sessionId}:`, err);
    });

    archive.pipe(output);

    // Add files to archive
    for (const file of filesToAdd) {
      archive.file(file.path, { name: file.name });
    }

    archive.finalize();
  } catch (error) {
    session.status = 'error';
    session.error = error.message;
    console.error(`[ERROR] Compression error for ${sessionId}:`, error);
  }
}

/**
 * Helper: Get progress message
 */
function getProgressMessage(session) {
  if (session.status === 'preparing') {
    return `Preparing ${session.fileCount} files... (${session.progress}%)`;
  } else if (session.status === 'ready') {
    return 'Ready to download!';
  } else if (session.status === 'error') {
    return `Error: ${session.error}`;
  }
  return 'Processing...';
}

/**
 * API: POST /api/download-multiple
 * Downloads multiple files as ZIP
 * Optimized for large files (up to 5GB+)
 */
app.post('/api/download-multiple', (req, res) => {
  try {
    const { paths } = req.body;
    if (!paths || !Array.isArray(paths) || paths.length === 0) {
      return res.status(400).json({ error: 'paths array is required' });
    }

    // Validate all paths
    const validatedPaths = paths.map(p => validatePath(p));

    // Calculate total size
    let totalSize = 0;
    const filesToAdd = [];
    
    for (const filePath of validatedPaths) {
      if (fs.existsSync(filePath)) {
        const stats = fs.lstatSync(filePath);
        if (stats.isFile()) {
          totalSize += stats.size;
          filesToAdd.push({ path: filePath, name: path.basename(filePath), size: stats.size });
        }
      }
    }

    // Warn if total size > 5GB
    if (totalSize > 5 * 1024 * 1024 * 1024) {
      console.warn(`[WARNING] Large ZIP file requested: ${(totalSize / 1024 / 1024 / 1024).toFixed(2)} GB`);
    }

    // Create archive with optimized settings for large files
    const archive = archiver('zip', {
      zlib: { level: COMPRESSION_LEVEL } // 0 = no compression (fastest), 9 = max compression
    });

    // Set response headers
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="files.zip"`);
    res.setHeader('Transfer-Encoding', 'chunked');

    // Handle errors before piping
    archive.on('error', (err) => {
      console.error('[ERROR] Archive error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to create archive' });
      } else {
        res.end();
      }
    });

    // Pipe archive to response (streaming)
    archive.pipe(res);

    // Add files to archive with streaming
    for (const file of filesToAdd) {
      try {
        archive.file(file.path, { name: file.name });
      } catch (err) {
        console.error(`[ERROR] Failed to add file ${file.path}:`, err);
      }
    }

    // Finalize archive
    archive.finalize();

    // Log download info
    console.log(`[INFO] ZIP download started - ${filesToAdd.length} files, ${(totalSize / 1024 / 1024).toFixed(2)} MB`);

    // Handle response errors
    res.on('error', (err) => {
      console.error('[ERROR] Response error:', err);
      archive.destroy();
    });

  } catch (error) {
    console.error('[ERROR] Download-multiple error:', error);
    if (!res.headersSent) {
      res.status(403).json({ error: error.message });
    } else {
      res.end();
    }
  }
});

app.listen(PORT, () => {
  console.log(`-------------------------------------------`);
  console.log(`LocalDrive Backend running on port ${PORT}`);
  console.log(`Storage root: ${STORAGE_ROOT}`);
  console.log(`Access at: http://localhost:${PORT}`);
  console.log(`-------------------------------------------`);
});
