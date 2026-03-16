import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getArticle, likeArticle, deleteArticle } from '../api/client';

export default function ArticleDetailPage() {
  const { articleId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [liking, setLiking] = useState(false);

  useEffect(() => {
    getArticle(articleId)
      .then(setArticle)
      .catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [articleId]);

  const handleLike = async () => {
    if (!user || liking) return;
    setLiking(true);
    try {
      const res = await likeArticle(articleId);
      setArticle(prev => ({
        ...prev,
        likeCount: res.likeCount,
        likedBy: res.liked
          ? [...(prev.likedBy || []), user.userId]
          : (prev.likedBy || []).filter(id => id !== user.userId),
      }));
    } catch {}
    setLiking(false);
  };

  const handleDelete = async () => {
    if (!window.confirm('この記事を削除しますか？')) return;
    try {
      await deleteArticle(articleId);
      navigate('/');
    } catch { alert('削除に失敗しました'); }
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
      <p style={{ color: 'var(--muted)' }}>読み込み中...</p>
    </div>
  );
  if (!article) return null;

  const isAuthor = user?.userId === article.userId;
  const isLiked = (article.likedBy || []).includes(user?.userId);

  return (
    <div className="main">
      <div className="container-narrow" style={{ padding: '40px 24px 80px' }}>

        {/* Back */}
        <Link to="/" style={{ fontSize: 13, color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: 4, marginBottom: 28 }}>
          ← 一覧に戻る
        </Link>

        {/* Thumbnail */}
        {article.thumbnailUrl && (
          <img src={article.thumbnailUrl} alt={article.title}
            style={{ width: '100%', maxHeight: 420, objectFit: 'cover', borderRadius: 12, marginBottom: 32 }}
            onError={e => { e.target.style.display = 'none'; }}
          />
        )}

        {/* Tags */}
        {article.tags?.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
            {article.tags.map(t => <span key={t} className="tag">#{t}</span>)}
          </div>
        )}

        {/* Title */}
        <h1 style={{ fontSize: 'clamp(22px,4vw,32px)', fontWeight: 800, lineHeight: 1.35, marginBottom: 20 }}>
          {article.title}
        </h1>

        {/* Meta */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          padding: '14px 0', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)',
          marginBottom: 36, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: '50%', background: 'var(--accent)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff', fontSize: 16 }}>
              {(article.displayName || '?')[0].toUpperCase()}
            </div>
            <div>
              <p style={{ fontSize: 14, fontWeight: 600 }}>{article.displayName}</p>
              <p style={{ fontSize: 12, color: 'var(--muted)' }}>{new Date(article.createdAt).toLocaleDateString('ja-JP')}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button onClick={handleLike} disabled={!user || liking}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 16px', borderRadius: 20,
                background: isLiked ? '#ff6b6b20' : 'var(--surface2)',
                color: isLiked ? '#ff6b6b' : 'var(--muted)',
                border: `1px solid ${isLiked ? '#ff6b6b50' : 'var(--border)'}`,
                fontSize: 14, fontWeight: 600, cursor: user ? 'pointer' : 'default', transition: 'all 0.15s' }}>
              {isLiked ? '❤️' : '🤍'} {article.likeCount || 0}
            </button>
            {isAuthor && (
              <>
                <Link to={`/articles/${articleId}/edit`} className="btn btn-outline" style={{ padding: '6px 14px', fontSize: 13 }}>
                  ✏️ 編集
                </Link>
                <button onClick={handleDelete} className="btn btn-danger" style={{ padding: '6px 14px', fontSize: 13 }}>
                  🗑️ 削除
                </button>
              </>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="article-body" dangerouslySetInnerHTML={{ __html: article.body }} />

        {/* Bottom like */}
        <div style={{ marginTop: 56, paddingTop: 28, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'center' }}>
          <button onClick={handleLike} disabled={!user || liking}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 32px', borderRadius: 999,
              background: isLiked ? '#ff6b6b20' : 'var(--surface2)',
              color: isLiked ? '#ff6b6b' : 'var(--muted)',
              border: `1px solid ${isLiked ? '#ff6b6b50' : 'var(--border)'}`,
              fontSize: 18, fontWeight: 700, cursor: user ? 'pointer' : 'default', transition: 'all 0.2s' }}>
            {isLiked ? '❤️' : '🤍'} {article.likeCount || 0}
          </button>
        </div>

        <div style={{ marginTop: 40, textAlign: 'center' }}>
          <Link to="/" style={{ color: 'var(--accent)', fontSize: 14 }}>← 一覧に戻る</Link>
        </div>
      </div>
    </div>
  );
}
