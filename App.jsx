import { useState } from 'react';
import api from '../api.js';

const STATUS_LABELS = {
  uploaded: 'Subido',
  processing: 'Procesando...',
  indexed: 'Indexado (listo para IA)',
  error: 'Error',
};

export default function DocumentList({ documents, onChange }) {
  const [editingId, setEditingId] = useState(null);
  const [tagsDraft, setTagsDraft] = useState('');

  async function handleDownload(doc) {
    const res = await api.get(`/documents/${doc.id}/download`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.download = doc.originalName;
    link.click();
    window.URL.revokeObjectURL(url);
  }

  async function handleDelete(doc) {
    if (!confirm(`¿Eliminar "${doc.originalName}"? Esta acción no se puede deshacer.`)) return;
    await api.delete(`/documents/${doc.id}`);
    onChange?.();
  }

  async function handleSaveTags(doc) {
    await api.patch(`/documents/${doc.id}/tags`, { tags: tagsDraft });
    setEditingId(null);
    onChange?.();
  }

  async function handleReindex(doc) {
    await api.post(`/ai/index/${doc.id}`);
    onChange?.();
  }

  if (documents.length === 0) {
    return <p className="empty">No hay documentos todavía.</p>;
  }

  return (
    <table className="doc-table">
      <thead>
        <tr>
          <th>Nombre</th>
          <th>Tipo</th>
          <th>Tamaño</th>
          <th>Etiquetas</th>
          <th>Estado IA</th>
          <th>Fecha</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>
        {documents.map((doc) => (
          <tr key={doc.id}>
            <td>{doc.originalName}</td>
            <td>{doc.extension}</td>
            <td>{(doc.sizeBytes / 1024).toFixed(1)} KB</td>
            <td>
              {editingId === doc.id ? (
                <span className="inline-edit">
                  <input
                    value={tagsDraft}
                    onChange={(e) => setTagsDraft(e.target.value)}
                    placeholder="tag1, tag2"
                  />
                  <button onClick={() => handleSaveTags(doc)}>Guardar</button>
                </span>
              ) : (
                <span
                  className="tags"
                  onClick={() => {
                    setEditingId(doc.id);
                    setTagsDraft(doc.tags.join(', '));
                  }}
                  title="Click para editar"
                >
                  {doc.tags.length ? doc.tags.join(', ') : '— añadir —'}
                </span>
              )}
            </td>
            <td className={`status status-${doc.status}`}>
              {STATUS_LABELS[doc.status] || doc.status}
              {doc.status === 'error' && (
                <button className="link-btn" onClick={() => handleReindex(doc)}>
                  Reintentar
                </button>
              )}
            </td>
            <td>{new Date(doc.createdAt).toLocaleString()}</td>
            <td>
              <button onClick={() => handleDownload(doc)}>Descargar</button>
              <button className="danger" onClick={() => handleDelete(doc)}>
                Borrar
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
