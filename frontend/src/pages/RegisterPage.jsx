import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { loginUser } = useAuth();
  const [form, setForm] = useState({ username: '', displayName: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) { setError('パスワードは6文字以上にしてください'); return; }
    setLoading(true); setError('');
    try {
      const { token, user } = await register(form.username, form.displayName, form.password);
      loginUser(token, user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || '登録に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: 'calc(100vh - 56px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div className="card" style={{ width: '100%', maxWidth: 420, padding: 40 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>新規登録</h1>
        <p style={{ fontSize: 14, color: 'var(--muted)', marginBottom: 28 }}>
          すでにアカウントをお持ちの方は <Link to="/login" style={{ color: 'var(--accent)' }}>ログイン</Link>
        </p>

        {error && (
          <div style={{ background: '#ef444415', border: '1px solid #ef444430', borderRadius: 8, padding: '10px 14px', marginBottom: 20, color: 'var(--red)', fontSize: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">ユーザー名（半角英数字）</label>
            <input
              className="form-input"
              value={form.username}
              onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
              placeholder="username"
              pattern="[a-zA-Z0-9_-]+"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">表示名</label>
            <input
              className="form-input"
              value={form.displayName}
              onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))}
              placeholder="山田 太郎"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">パスワード（6文字以上）</label>
            <input
              type="password"
              className="form-input"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              placeholder="••••••••"
              minLength={6}
              required
            />
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }} disabled={loading}>
            {loading ? '登録中...' : 'アカウントを作成'}
          </button>
        </form>
      </div>
    </div>
  );
}
