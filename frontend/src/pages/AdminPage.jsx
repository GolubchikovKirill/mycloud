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
      <h1>Пользователи</h1>
      {status === 'loading' && <p>Загрузка…</p>}
      <table>
        <thead>
          <tr>
            <th>Логин</th>
            <th>Полное имя</th>
            <th>Email</th>
            <th>Администратор</th>
            <th>Файлов</th>
            <th>Размер</th>
            <th>Хранилище</th>
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          {items.map((u) => (
            <tr key={u.id}>
              <td>{u.username}</td>
              <td>{u.full_name || '—'}</td>
              <td>{u.email}</td>
              <td>{u.is_admin ? 'да' : 'нет'}</td>
              <td>{u.file_count}</td>
              <td>{formatSize(u.files_size)}</td>
              <td><Link to={`/storage?owner=${u.id}`}>Открыть</Link></td>
              <td>
                <button type="button" onClick={() => handleToggleAdmin(u)} disabled={u.id === currentUser.id}>
                  {u.is_admin ? 'Снять админа' : 'Сделать админом'}
                </button>
                {' '}
                <button type="button" onClick={() => handleDelete(u.id)} disabled={u.id === currentUser.id}>
                  Удалить
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminPage;
