import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/authSlice';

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
      <Link to="/" className="brand">My Cloud</Link>
      {user ? (
        <span>
          {user.full_name || user.username}
          {' · '}
          <Link to="/storage">Хранилище</Link>
          {user.is_admin && (
            <>
              {' · '}
              <Link to="/admin">Пользователи</Link>
            </>
          )}
          {' · '}
          <button type="button" onClick={handleLogout}>Выход</button>
        </span>
      ) : (
        <span>
          <Link to="/login">Вход</Link>
          {' · '}
          <Link to="/register">Регистрация</Link>
        </span>
      )}
    </nav>
  );
}

export default NavBar;
