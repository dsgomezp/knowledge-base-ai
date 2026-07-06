import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import db from '../config/db.js';
import { storageDir } from '../config/db.js';
import { extractText, saveExtractedText } from '../services/extraction.service.js';
import { chunkText } from '../utils/chunk.js';
import { embedBatch } from '../services/embedding.service.js';
import { upsertVectors, deleteByDocument } from '../services/vectorstore.service.js';

/**
 * Sube un documento, lo guarda con metadatos y lanza el procesamiento
 * automático (extracción de texto + embeddings) en segundo plano.
 */
export async function uploadDocument(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'No se recibió ningún archivo.' });
  }

  const id = uuidv4();
  const ext = path.extname(req.file.originalname).toLowerCase();
  const tags = parseTags(req.body.tags);

  db.prepare(
    `INSERT INTO documents
     (id, user_id, original_name, stored_name, mime_type, extension, size_bytes, tags, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'uploaded')`
  ).run(
    id,
    req.user.id,
    req.file.originalname,
    req.file.filename,
    req.file.mimetype,
    ext,
    req.file.size,
    JSON.stringify(tags)
  );

  const doc = getDocumentRow(id);
  res.status(201).json({ document: toPublicDocument(doc) });

  // Procesamiento asíncrono: no bloquea la respuesta HTTP al usuario.
  processDocument(id).catch((err) => {
    console.error(`Error procesando documento ${id}:`, err.message);
    db.prepare(
      `UPDATE documents SET status = 'error', error_message = ? WHERE id = ?`
    ).run(err.message, id);
  });
}

/**
 * Pipeline de IA: extracción de texto -> chunking -> embeddings -> vector store.
 * Se puede volver a invocar manualmente vía POST /api/ai/index/:id
 */
export async function processDocument(documentId) {
  const doc = getDocumentRow(documentId);
  if (!doc) throw new Error('Documento no encontrado.');

  db.prepare(`UPDATE documents SET status = 'processing' WHERE id = ?`).run(documentId);

  const filePath = path.join(storageDir, 'uploads', doc.stored_name);
  const text = await extractText(filePath, doc.extension);
  const textPath = saveExtractedText(storageDir, documentId, text);

  const chunks = chunkText(text);
  if (chunks.length > 0) {
    const vectors = await embedBatch(chunks);
    const records = chunks.map((chunkTextValue, idx) => ({
      documentId,
      userId: doc.user_id,
      chunkIndex: idx,
      text: chunkTextValue,
      vector: vectors[idx],
      meta: { originalName: doc.original_name, tags: JSON.parse(doc.tags) },
    }));
    upsertVectors(records);
  }

  db.prepare(
    `UPDATE documents SET status = 'indexed', extracted_text_path = ? WHERE id = ?`
  ).run(textPath, documentId);
}

export function listDocuments(req, res) {
  const { tag, q } = req.query;
  const isAdmin = req.user.role === 'admin';

  let rows = isAdmin
    ? db.prepare('SELECT * FROM documents ORDER BY created_at DESC').all()
    : db
        .prepare('SELECT * FROM documents WHERE user_id = ? ORDER BY created_at DESC')
        .all(req.user.id);

  if (tag) {
    rows = rows.filter((r) => JSON.parse(r.tags).includes(tag));
  }
  if (q) {
    const query = q.toLowerCase();
    rows = rows.filter((r) => r.original_name.toLowerCase().includes(query));
  }

  res.json({ documents: rows.map(toPublicDocument) });
}

export function downloadDocument(req, res) {
  const doc = getDocumentRow(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Documento no encontrado.' });
  if (!canAccess(req.user, doc)) {
    return res.status(403).json({ error: 'No tienes acceso a este documento.' });
  }

  const filePath = path.join(storageDir, 'uploads', doc.stored_name);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'El archivo ya no existe en almacenamiento.' });
  }

  res.download(filePath, doc.original_name);
}

export function updateTags(req, res) {
  const doc = getDocumentRow(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Documento no encontrado.' });
  if (!canAccess(req.user, doc)) {
    return res.status(403).json({ error: 'No tienes acceso a este documento.' });
  }

  const tags = parseTags(req.body.tags);
  db.prepare('UPDATE documents SET tags = ? WHERE id = ?').run(JSON.stringify(tags), doc.id);
  res.json({ document: toPublicDocument(getDocumentRow(doc.id)) });
}

export function deleteDocument(req, res) {
  const doc = getDocumentRow(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Documento no encontrado.' });
  if (!canAccess(req.user, doc)) {
    return res.status(403).json({ error: 'No tienes acceso a este documento.' });
  }

  const filePath = path.join(storageDir, 'uploads', doc.stored_name);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  if (doc.extracted_text_path && fs.existsSync(doc.extracted_text_path)) {
    fs.unlinkSync(doc.extracted_text_path);
  }

  deleteByDocument(doc.id);
  db.prepare('DELETE FROM documents WHERE id = ?').run(doc.id);

  res.json({ success: true });
}

// ---------- Helpers ----------

function getDocumentRow(id) {
  return db.prepare('SELECT * FROM documents WHERE id = ?').get(id);
}

function canAccess(user, doc) {
  return user.role === 'admin' || user.id === doc.user_id;
}

function parseTags(tagsInput) {
  if (!tagsInput) return [];
  if (Array.isArray(tagsInput)) return tagsInput.map(String);
  // Permite recibir "tag1,tag2,tag3" como string
  return String(tagsInput)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

function toPublicDocument(row) {
  return {
    id: row.id,
    userId: row.user_id,
    originalName: row.original_name,
    mimeType: row.mime_type,
    extension: row.extension,
    sizeBytes: row.size_bytes,
    tags: JSON.parse(row.tags),
    status: row.status,
    errorMessage: row.error_message,
    createdAt: row.created_at,
  };
}

export { getDocumentRow, canAccess, toPublicDocument };
