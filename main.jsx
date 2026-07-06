import { useState } from 'react';
import api from '../api.js';

export default function UploadForm({ onUploaded }) {
  const [file, setFile] = useState(null);
  const [tags, setTags] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('tags', tags);

    try {
      await api.post('/documents/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFile(null);
      setTags('');
      e.target.reset();
      onUploaded?.();
    } catch (err) {
      setError(err.response?.data?.error || 'Error al subir el archivo.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <form className="upload-form" onSubmit={handleSubmit}>
      <h3>Subir documento</h3>
      <input
        type="file"
        accept=".pdf,.docx,.txt,.png,.jpg,.jpeg"
        onChange={(e) => setFile(e.target.files[0])}
        required
      />
      <input
        type="text"
        placeholder="Etiquetas separadas por coma (ej: finanzas, 2026)"
        value={tags}
        onChange={(e) => setTags(e.target.value)}
      />
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={uploading}>
        {uploading ? 'Subiendo...' : 'Subir'}
      </button>
    </form>
  );
}
