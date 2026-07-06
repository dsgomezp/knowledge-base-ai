import fs from 'fs';
import db from '../config/db.js';
import { getDocumentRow, canAccess, toPublicDocument } from './documents.controller.js';
import { processDocument } from './documents.controller.js';
import { embedText } from '../services/embedding.service.js';
import { similaritySearch } from '../services/vectorstore.service.js';

/**
 * Devuelve el contenido de texto extraído de un documento.
 * Pensado para que una IA externa (o un pipeline RAG) pueda leer
 * directamente el contenido sin tener que parsear el archivo original.
 */
export function getDocumentContent(req, res) {
  const doc = getDocumentRow(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Documento no encontrado.' });
  if (!canAccess(req.user, doc)) {
    return res.status(403).json({ error: 'No tienes acceso a este documento.' });
  }
  if (!doc.extracted_text_path || !fs.existsSync(doc.extracted_text_path)) {
    return res.status(409).json({ error: 'El documento aún no ha sido procesado.', status: doc.status });
  }

  const content = fs.readFileSync(doc.extracted_text_path, 'utf-8');
  res.json({ document: toPublicDocument(doc), content });
}

/**
 * Fuerza (re)procesamiento de un documento: extracción + embeddings.
 * Útil si falló el procesamiento automático o si se cambia de proveedor
 * de embeddings y se quiere reindexar.
 */
export async function reindexDocument(req, res) {
  const doc = getDocumentRow(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Documento no encontrado.' });
  if (!canAccess(req.user, doc)) {
    return res.status(403).json({ error: 'No tienes acceso a este documento.' });
  }

  try {
    await processDocument(doc.id);
    res.json({ document: toPublicDocument(getDocumentRow(doc.id)) });
  } catch (err) {
    res.status(500).json({ error: `Error al reindexar: ${err.message}` });
  }
}

/**
 * Endpoint principal de consulta para una IA (RAG).
 * Recibe una pregunta en lenguaje natural, la convierte en embedding,
 * busca los fragmentos más relevantes en la base vectorial respetando
 * el control de acceso del usuario, y devuelve el contexto listo para
 * inyectar en el prompt de un LLM.
 *
 * Body: { "question": "...", "topK": 5 }
 */
export async function query(req, res) {
  const { question, topK } = req.body;
  if (!question || typeof question !== 'string') {
    return res.status(400).json({ error: 'El campo "question" es obligatorio.' });
  }

  try {
    const queryVector = await embedText(question);

    // Control de acceso: los usuarios normales sólo consultan sus propios
    // documentos; los admin consultan toda la base de conocimiento.
    let allowedDocumentIds;
    if (req.user.role !== 'admin') {
      const rows = db
        .prepare('SELECT id FROM documents WHERE user_id = ?')
        .all(req.user.id);
      allowedDocumentIds = rows.map((r) => r.id);
    }

    const results = similaritySearch(queryVector, topK || 5, { allowedDocumentIds });

    res.json({
      question,
      results: results.map((r) => ({
        documentId: r.documentId,
        chunkIndex: r.chunkIndex,
        text: r.text,
        score: r.score,
        meta: r.meta,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: `Error al consultar la base de conocimiento: ${err.message}` });
  }
}
