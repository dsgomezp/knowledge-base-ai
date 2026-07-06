import { useState } from 'react';
import api from '../api.js';

export default function AiQueryPanel() {
  const [question, setQuestion] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/ai/query', { question, topK: 5 });
      setResults(res.data.results);
    } catch (err) {
      setError(err.response?.data?.error || 'Error al consultar.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ai-panel">
      <h3>Consultar base de conocimiento (IA / RAG)</h3>
      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Escribe una pregunta sobre tus documentos..."
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          required
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Buscando...' : 'Preguntar'}
        </button>
      </form>
      {error && <p className="error">{error}</p>}
      {results && (
        <div className="ai-results">
          {results.length === 0 && <p>No se encontraron fragmentos relevantes.</p>}
          {results.map((r, i) => (
            <div key={i} className="ai-result-card">
              <div className="ai-result-header">
                <strong>{r.meta?.originalName || r.documentId}</strong>
                <span>score: {r.score.toFixed(3)}</span>
              </div>
              <p>{r.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
