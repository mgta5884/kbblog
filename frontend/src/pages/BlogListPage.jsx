import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getArticles } from '../api/client';

function ArticleCard({ article }) {
  return (
    <Link to={`/articles/${article.articleId}`} style={{ textDecoration: 'none' }}>
      <div className="card" style={{ overflow: 'hidden', transition: 'transform 0.15s, box-shadow 0.15s' }}
        onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,0,0,0.3)'; }}
        onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = ''; }}
      >
        {article.thumbnailUrl && (
          <img src={article.thumbnailUrl} alt={article.title}
            style={{ width: '100%', height: 180, objectFit: 'cover' }}
            onError={e => { e.target.style.display = 'none'; }}
          />
        )}
        {!article.thumbnailUrl && (
          <div style={{ height: 100, background: 'var(--surface2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span style={{ fontSize: 36 }}>✍️</span>
          </div>
        )}
        <div style={{ padding: '16px 18px 18px' }}>
          {article.tags?.length > 0 && (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              {article.tags.slice(0, 3).map(t => (
                <span key={t} className="tag">#{t}</span>
              ))}
            </div>
          )}
          <h2 style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.45, marginBottom: 8, color: 'var(--text)',
            display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {article.title}
          </h2>
          <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.65, marginBottom: 14,
            display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {article.excerpt}
          </p>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: 'var(--muted)' }}>
            <span>{article.displayName}</span>
            <div style={{ display: 'flex', gap: 12 }}>
              <span>❤️ {article.likeCount || 0}</span>
              <span>{new Date(article.createdAt).toLocaleDateString('ja-JP')}</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function BlogListPage() {
  const { user } = useAuth();
  const [articles, setArticles] = useState([]);
  const [allTags, setAllTags] = useState([]);
  const [selectedTag, setSelectedTag] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getArticles(selectedTag ? { tag: selectedTag } : {})
      .then(data => {
        setArticles(data.articles || []);
        if (!selectedTag) {
          const tags = new Set();
          (data.articles || []).forEach(a => (a.tags || []).forEach(t => tags.add(t)));
          setAllTags([...tags]);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedTag]);

  return (
    <div className="main">
      <div className="container" style={{ padding: '40px 24px' }}>

        {/* Hero */}
        <div style={{ marginBottom: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 'clamp(24px,4vw,36px)', fontWeight: 800, letterSpacing: '-0.5px', marginBottom: 8,
              background: 'linear-gradient(135deg, var(--accent), #a78bfa)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              KBblog
            </h1>
            <p style={{ fontSize: 14, color: 'var(--muted)' }}>知識と経験を、言葉にする場所</p>
          </div>
          {user && (
            <Link to="/write" className="btn btn-primary">✏️ 記事を書く</Link>
          )}
        </div>

        {/* Tags */}
        {allTags.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 28 }}>
            <button
              onClick={() => setSelectedTag(null)}
              className="tag"
              style={{ cursor: 'pointer', background: !selectedTag ? 'var(--accent)' : 'var(--surface2)', color: !selectedTag ? '#fff' : 'var(--muted)', border: 'none' }}
            >すべて</button>
            {allTags.map(tag => (
              <button key={tag}
                onClick={() => setSelectedTag(tag === selectedTag ? null : tag)}
                className="tag"
                style={{ cursor: 'pointer', background: selectedTag === tag ? 'var(--accent)' : 'var(--surface2)', color: selectedTag === tag ? '#fff' : 'var(--muted)', border: 'none' }}
              >#{tag}</button>
            ))}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="card" style={{ overflow: 'hidden' }}>
                <div className="skeleton" style={{ height: 100 }} />
                <div style={{ padding: 18 }}>
                  <div className="skeleton" style={{ height: 16, width: '80%', marginBottom: 10 }} />
                  <div className="skeleton" style={{ height: 13, width: '100%', marginBottom: 6 }} />
                  <div className="skeleton" style={{ height: 13, width: '60%' }} />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && articles.length === 0 && (
          <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--muted)' }}>
            <p style={{ fontSize: 48, marginBottom: 16 }}>✍️</p>
            <p style={{ fontSize: 16, marginBottom: 12 }}>まだ記事がありません</p>
            {user && <Link to="/write" style={{ color: 'var(--accent)' }}>最初の記事を書く →</Link>}
            {!user && <Link to="/register" style={{ color: 'var(--accent)' }}>登録して書く →</Link>}
          </div>
        )}

        {/* Grid */}
        {!loading && articles.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
            {articles.map(a => <ArticleCard key={a.articleId} article={a} />)}
          </div>
        )}
      </div>
    </div>
  );
}
