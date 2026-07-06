* { box-sizing: border-box; }
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background: #f4f6f8;
  color: #1a1a1a;
}
.center { display: flex; justify-content: center; align-items: center; height: 100vh; }

.app { max-width: 960px; margin: 0 auto; padding: 24px; }
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}
.user-info { display: flex; gap: 12px; align-items: center; }

section {
  background: white;
  border-radius: 10px;
  padding: 20px;
  margin-bottom: 20px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}

.auth-card {
  max-width: 360px;
  margin: 80px auto;
  background: white;
  padding: 32px;
  border-radius: 10px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.08);
}
.auth-card form { display: flex; flex-direction: column; gap: 12px; }
.auth-card label { display: flex; flex-direction: column; gap: 4px; font-size: 14px; }

input, button {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #ccc;
  font-size: 14px;
}
button {
  background: #2563eb;
  color: white;
  border: none;
  cursor: pointer;
}
button:hover { background: #1d4ed8; }
button.danger { background: #dc2626; margin-left: 6px; }
button.danger:hover { background: #b91c1c; }
button.link-btn { background: none; color: #2563eb; padding: 0; margin-left: 8px; }

.upload-form { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
.search-bar { display: flex; gap: 12px; margin-bottom: 16px; }

.doc-table { width: 100%; border-collapse: collapse; font-size: 14px; }
.doc-table th, .doc-table td { text-align: left; padding: 8px; border-bottom: 1px solid #eee; }
.tags { cursor: pointer; color: #555; }
.inline-edit { display: flex; gap: 6px; }

.status-error { color: #dc2626; }
.status-indexed { color: #16a34a; }
.status-processing, .status-uploaded { color: #d97706; }

.error { color: #dc2626; font-size: 13px; }
.empty { color: #777; }

.ai-panel form { display: flex; gap: 10px; margin-bottom: 12px; }
.ai-panel input { flex: 1; }
.ai-result-card {
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 10px;
  margin-bottom: 10px;
  background: #fafafa;
}
.ai-result-header { display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 6px; color: #555; }
