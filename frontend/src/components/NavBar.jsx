import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/authSlice';

function initials(user) {
  const source = user.full_name?.trim() || user.username;
  return source.slice(0, 2).toUpperCase();
}

function NavBar() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <rect x="2" y="6" width="12" height="12" rx="3" fill="#0b6e4f" />
          <rect x="6" y="2" width="12" height="12" rx="3" fill="#faf8f4" fillOpacity="0.9" />
        </svg>
        My Cloud
      </Link>
      {user ? (
        <div className="who">
          <Link to="/storage">Хранилище</Link>
          {user.is_admin && <Link to="/admin">Пользователи</Link>}
          <button type="button" className="link" onClick={handleLogout}>Выход</button>
          <span className="avatar">{initials(user)}</span>
        </div>
      ) : (
        <div className="links">
          <Link to="/login">Вход</Link>
          <Link to="/register">Регистрация</Link>
        </div>
      )}
    </nav>
  );
}

export default NavBar;
