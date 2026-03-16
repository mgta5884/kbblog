import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { createArticle, updateArticle, getArticleForEdit } from '../api/client';

function TBtn({ active, onClick, title, children }) {
  return (
    <button type="button" onClick={onClick} title={title} style={{
      padding: '4px 9px', borderRadius: 5, fontSize: 13, fontWeight: 600, lineHeight: 1.4,
      background: active ? 'var(--accent)' : 'var(--surface3)',
      color: active ? '#fff' : 'var(--text)',
      border: '1px solid var(--border)', cursor: 'pointer', transition: 'all 0.1s',
    }}>{children}</button>
  );
}

export default function ArticleEditorPage() {
  const { articleId } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(articleId);

  const [title, setTitle] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [status, setStatus] = useState('draft');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(isEdit);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Image,
      Link.configure({ openOnClick: false }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: '記事の内容を書いてください...' }),
    ],
    content: '',
    editorProps: {
      attributes: { class: 'tiptap-editor' },
    },
  });

  useEffect(() => {
    if (isEdit && editor) {
      getArticleForEdit(articleId)
        .then(article => {
          setTitle(article.title || '');
          setThumbnailUrl(article.thumbnailUrl || '');
          setTagsInput((article.tags || []).join(', '));
          setStatus(article.status || 'draft');
          editor.commands.setContent(article.body || '');
        })
        .catch(() => navigate('/me'))
        .finally(() => setLoading(false));
    }
  }, [isEdit, articleId, editor]);

  const handleSave = async (overrideStatus) => {
    if (!editor || !title.trim()) { setError('タイトルを入力してください'); return; }
    setSaving(true); setError('');
    try {
      const tags = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
      const data = { title: title.trim(), body: editor.getHTML(), status: overrideStatus || status, thumbnailUrl: thumbnailUrl || null, tags };
      const result = isEdit ? await updateArticle(articleId, data) : await createArticle(data);
      navigate(`/articles/${result.articleId}`);
    } catch (err) {
      setError(err.response?.data?.error || '保存に失敗しました');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><p style={{ color: 'var(--muted)' }}>読み込み中...</p></div>;

  return (
    <div className="main">
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px 80px' }}>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h1 style={{ fontSize: 20, fontWeight: 700 }}>{isEdit ? '記事を編集' : '新しい記事'}</h1>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={() => handleSave('draft')} disabled={saving} className="btn btn-outline">
              下書き保存
            </button>
            <button type="button" onClick={() => handleSave('published')} disabled={saving} className="btn btn-primary">
              {saving ? '保存中...' : '公開する'}
            </button>
          </div>
        </div>

        {error && (
          <div style={{ background: '#ef444415', border: '1px solid #ef444430', borderRadius: 8, padding: '10px 14px', marginBottom: 16, color: 'var(--red)', fontSize: 14 }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Title */}
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="タイトル"
            style={{ fontSize: 26, fontWeight: 700, padding: '10px 0', background: 'transparent',
              border: 'none', borderBottom: '1px solid var(--border)', color: 'var(--text)',
              outline: 'none', width: '100%' }} />

          {/* Thumbnail + Tags + Status */}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <input value={thumbnailUrl} onChange={e => setThumbnailUrl(e.target.value)}
              placeholder="サムネイルURL（任意）"
              className="form-input" style={{ flex: 2, minWidth: 200 }} />
            <input value={tagsInput} onChange={e => setTagsInput(e.target.value)}
              placeholder="タグ（カンマ区切り）"
              className="form-input" style={{ flex: 2, minWidth: 160 }} />
            <select value={status} onChange={e => setStatus(e.target.value)}
              className="form-input" style={{ flex: '0 0 auto', width: 'auto' }}>
              <option value="draft">下書き</option>
              <option value="published">公開</option>
            </select>
          </div>

          {/* Editor */}
          <div className="tiptap-editor card" style={{ overflow: 'hidden' }}>
            {editor && (
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', padding: '10px 12px', borderBottom: '1px solid var(--border)', background: 'var(--surface2)' }}>
                <TBtn active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()} title="太字"><b>B</b></TBtn>
                <TBtn active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()} title="斜体"><i>I</i></TBtn>
                <TBtn active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()} title="下線"><u>U</u></TBtn>
                <span style={{ width: 1, background: 'var(--border)', margin: '0 4px' }} />
                <TBtn active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="見出し1">H1</TBtn>
                <TBtn active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="見出し2">H2</TBtn>
                <TBtn active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="見出し3">H3</TBtn>
                <span style={{ width: 1, background: 'var(--border)', margin: '0 4px' }} />
                <TBtn active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()} title="箇条書き">•—</TBtn>
                <TBtn active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="番号付き">1.</TBtn>
                <TBtn active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="引用">"</TBtn>
                <TBtn active={editor.isActive('codeBlock')} onClick={() => editor.chain().focus().toggleCodeBlock().run()} title="コードブロック">{`</>`}</TBtn>
                <span style={{ width: 1, background: 'var(--border)', margin: '0 4px' }} />
                <TBtn active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()} title="左揃え">≡L</TBtn>
                <TBtn active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()} title="中央揃え">≡C</TBtn>
                <TBtn active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()} title="右揃え">≡R</TBtn>
                <span style={{ width: 1, background: 'var(--border)', margin: '0 4px' }} />
                <TBtn active={editor.isActive('link')} onClick={() => {
                  const url = window.prompt('URL:');
                  if (url) editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
                }} title="リンク">🔗</TBtn>
                <TBtn active={false} onClick={() => {
                  const url = window.prompt('画像URL:');
                  if (url) editor.chain().focus().setImage({ src: url }).run();
                }} title="画像">🖼</TBtn>
              </div>
            )}
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>
    </div>
  );
}
