import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getMyArticles, deleteArticle } from '../api/client';

export default function MyArticlesPage() {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyArticles()
      .then(data => setArticles(data.articles || []))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (articleId) => {
    if (!window.confirm('この記事を削除しますか？')) return;
    try {
      await deleteArticle(articleId);
      setArticles(prev => prev.filter(a => a.articleId !== articleId));
    } catch { alert('削除に失敗しました'); }
  };

  return (
    <div className="main">
      <div className="container" style={{ padding: '40px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>マイ記事</h1>
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>下書き・公開中の記事一覧</p>
          </div>
          <Link to="/write" className="btn btn-primary">✏️ 新しい記事</Link>
        </div>

        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 72, borderRadius: 10 }} />)}
          </div>
        )}

        {!loading && articles.length === 0 && (
          <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--muted)' }}>
            <p style={{ fontSize: 40, marginBottom: 12 }}>✍️</p>
            <p style={{ marginBottom: 12 }}>まだ記事がありません</p>
            <Link to="/write" style={{ color: 'var(--accent)' }}>最初の記事を書く →</Link>
          </div>
        )}

        {!loading && articles.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {articles.map(article => (
              <div key={article.articleId} className="card"
                style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span className={article.status === 'published' ? 'badge-published' : 'badge-draft'}>
                      {article.status === 'published' ? '公開中' : '下書き'}
                    </span>
                    {article.tags?.map(t => <span key={t} className="tag" style={{ fontSize: 11 }}>#{t}</span>)}
                  </div>
                  <Link to={`/articles/${article.articleId}`} style={{ color: 'var(--text)' }}>
                    <h3 style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.4, marginBottom: 4 }}>
                      {article.title || '（タイトルなし）'}
                    </h3>
                  </Link>
                  <p style={{ fontSize: 12, color: 'var(--muted)' }}>
                    {new Date(article.createdAt).toLocaleDateString('ja-JP')} · ❤️ {article.likeCount || 0}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                  <Link to={`/articles/${article.articleId}/edit`} className="btn btn-outline" style={{ padding: '6px 14px', fontSize: 13 }}>
                    ✏️ 編集
                  </Link>
                  <button onClick={() => handleDelete(article.articleId)} className="btn btn-danger" style={{ padding: '6px 14px', fontSize: 13 }}>
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
