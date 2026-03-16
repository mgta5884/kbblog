import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Header() {
  const { user, logoutUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logoutUser();
    navigate('/');
  };

  return (
    <header className="header">
      <div className="header-inner">
        <NavLink to="/" className="header-logo">KBblog</NavLink>
        <nav className="header-nav">
          <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>記事一覧</NavLink>
        </nav>
        <div className="header-actions">
          {user ? (
            <>
              <NavLink
                to="/write"
                className="btn btn-primary"
                style={{ padding: '6px 16px', fontSize: 13 }}
              >
                ✏️ 書く
              </NavLink>
              <NavLink
                to="/me"
                style={{ fontSize: 13, color: 'var(--muted)', padding: '6px 12px', borderRadius: 8 }}
              >
                {user.displayName}
              </NavLink>
              <button
                onClick={handleLogout}
                className="btn btn-ghost"
                style={{ fontSize: 13 }}
              >
                ログアウト
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="btn btn-outline" style={{ padding: '6px 16px', fontSize: 13 }}>
                ログイン
              </NavLink>
              <NavLink to="/register" className="btn btn-primary" style={{ padding: '6px 16px', fontSize: 13 }}>
                登録
              </NavLink>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
