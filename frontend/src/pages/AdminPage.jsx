import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { deleteUser, fetchUsers, toggleAdmin } from '../store/usersSlice';

function formatSize(bytes) {
  if (!bytes) return '0 Б';
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
}

function initials(u) {
  const source = u.full_name?.trim() || u.username;
  return source.slice(0, 2).toUpperCase();
}

function AdminPage() {
  const dispatch = useDispatch();
  const { items, status } = useSelector((state) => state.users);
  const currentUser = useSelector((state) => state.auth.user);

  useEffect(() => {
    dispatch(fetchUsers());
  }, [dispatch]);

  const handleDelete = (id) => {
    if (window.confirm('Удалить пользователя?')) dispatch(deleteUser(id));
  };

  const handleToggleAdmin = (user) => {
    dispatch(toggleAdmin({ id: user.id, is_admin: !user.is_admin }));
  };

  return (
    <div>
      <div className="page-header">
        <h1>Пользователи</h1>
        {status === 'ready' && <span className="badge">{items.length}</span>}
      </div>
      {status === 'loading' && <p>Загрузка…</p>}
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Пользователь</th>
              <th>Email</th>
              <th>Роль</th>
              <th>Хранилище</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id}>
                <td>
                  <div className="user-cell">
                    <span className="avatar">{initials(u)}</span>
                    <div>
                      <div style={{ fontWeight: 500 }}>{u.full_name || u.username}</div>
                      <div style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>@{u.username}</div>
                    </div>
                  </div>
                </td>
                <td>{u.email}</td>
                <td>
                  <span className={u.is_admin ? 'badge' : 'badge badge-muted'}>
                    {u.is_admin ? 'администратор' : 'пользователь'}
                  </span>
                </td>
                <td>
                  <Link to={`/storage?owner=${u.id}`}>{u.file_count} файл(ов) · {formatSize(u.files_size)}</Link>
                </td>
                <td>
                  <div className="file-actions">
                    <button type="button" className="btn btn-sm" onClick={() => handleToggleAdmin(u)} disabled={u.id === currentUser.id}>
                      {u.is_admin ? 'Снять админа' : 'Сделать админом'}
                    </button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(u.id)} disabled={u.id === currentUser.id}>
                      Удалить
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminPage;
