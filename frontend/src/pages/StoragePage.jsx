import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { deleteFile, fetchFiles, updateFile, uploadFile } from '../store/filesSlice';

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString('ru-RU') : '—';
}

function StoragePage() {
  const dispatch = useDispatch();
  const { items, status } = useSelector((state) => state.files);
  const currentUser = useSelector((state) => state.auth.user);
  const [searchParams] = useSearchParams();
  const ownerId = searchParams.get('owner');
  const isOwnStorage = !ownerId || Number(ownerId) === currentUser?.id;

  const [file, setFile] = useState(null);
  const [comment, setComment] = useState('');
  const [uploadError, setUploadError] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editComment, setEditComment] = useState('');

  useEffect(() => {
    dispatch(fetchFiles(ownerId));
  }, [dispatch, ownerId]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setUploadError(null);
    try {
      await dispatch(uploadFile({ file, comment, ownerId })).unwrap();
      setFile(null);
      setComment('');
      e.target.reset();
    } catch (err) {
      setUploadError(err.file?.[0] || err.detail || 'Не удалось загрузить файл');
    }
  };

  const handleDelete = (id) => {
    if (window.confirm('Удалить файл?')) dispatch(deleteFile({ id, ownerId }));
  };

  const startEdit = (f) => {
    setEditingId(f.id);
    setEditName(f.original_name);
    setEditComment(f.comment);
  };

  const saveEdit = async (id) => {
    await dispatch(updateFile({ id, original_name: editName, comment: editComment, ownerId })).unwrap();
    setEditingId(null);
  };

  const copyShareLink = (url) => {
    navigator.clipboard.writeText(url);
  };

  return (
    <div>
      <h1>{isOwnStorage ? 'Моё хранилище' : `Хранилище пользователя #${ownerId}`}</h1>

      {isOwnStorage && (
        <form onSubmit={handleUpload} className="upload-form">
          <input type="file" onChange={(e) => setFile(e.target.files[0])} required />
          <input
            type="text"
            placeholder="Комментарий"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button type="submit">Загрузить</button>
        </form>
      )}
      {uploadError && <p className="error">{uploadError}</p>}

      {status === 'loading' && <p>Загрузка…</p>}
      {status === 'ready' && items.length === 0 && <p>Файлов нет.</p>}

      {items.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Имя</th>
              <th>Комментарий</th>
              <th>Размер</th>
              <th>Загружен</th>
              <th>Последнее скачивание</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            {items.map((f) =>
              editingId === f.id ? (
                <tr key={f.id}>
                  <td><input value={editName} onChange={(e) => setEditName(e.target.value)} /></td>
                  <td><input value={editComment} onChange={(e) => setEditComment(e.target.value)} /></td>
                  <td>{formatSize(f.size)}</td>
                  <td>{formatDate(f.uploaded_at)}</td>
                  <td>{formatDate(f.last_downloaded_at)}</td>
                  <td>
                    <button type="button" onClick={() => saveEdit(f.id)}>Сохранить</button>
                    {' '}
                    <button type="button" onClick={() => setEditingId(null)}>Отмена</button>
                  </td>
                </tr>
              ) : (
                <tr key={f.id}>
                  <td>{f.original_name}</td>
                  <td>{f.comment || '—'}</td>
                  <td>{formatSize(f.size)}</td>
                  <td>{formatDate(f.uploaded_at)}</td>
                  <td>{formatDate(f.last_downloaded_at)}</td>
                  <td>
                    <a href={f.download_url}>Скачать</a>
                    {' '}
                    <button type="button" onClick={() => startEdit(f)}>Переименовать</button>
                    {' '}
                    <button type="button" onClick={() => copyShareLink(f.share_url)}>Скопировать ссылку</button>
                    {' '}
                    <button type="button" onClick={() => handleDelete(f.id)}>Удалить</button>
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default StoragePage;
