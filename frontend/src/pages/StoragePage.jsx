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

function extensionOf(name) {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot + 1, dot + 5).toUpperCase() : '·';
}

function EmptyState() {
  return (
    <div className="empty-state">
      <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
        <rect x="6" y="10" width="28" height="22" rx="3" stroke="currentColor" strokeWidth="2" />
        <path d="M6 16H34" stroke="currentColor" strokeWidth="2" />
        <circle cx="12" cy="13" r="1.2" fill="currentColor" />
      </svg>
      <p>Пока ничего не загружено.</p>
    </div>
  );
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
      <div className="page-header">
        <h1>{isOwnStorage ? 'Моё хранилище' : `Хранилище пользователя #${ownerId}`}</h1>
        {status === 'ready' && <span className="badge">{items.length} файл(ов)</span>}
      </div>

      {isOwnStorage && (
        <form onSubmit={handleUpload} className="upload-form">
          <input type="file" onChange={(e) => setFile(e.target.files[0])} required />
          <input
            type="text"
            placeholder="Комментарий (необязательно)"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">Загрузить</button>
        </form>
      )}
      {uploadError && <p className="error">{uploadError}</p>}

      {status === 'loading' && <p>Загрузка…</p>}
      {status === 'ready' && items.length === 0 && <EmptyState />}

      {items.length > 0 && (
        <div className="file-list">
          {items.map((f) => (
            <div className="file-row" key={f.id}>
              <span className="file-icon">{extensionOf(f.original_name)}</span>

              {editingId === f.id ? (
                <div className="file-main file-comment-edit">
                  <input value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Имя файла" />
                  <input value={editComment} onChange={(e) => setEditComment(e.target.value)} placeholder="Комментарий" />
                </div>
              ) : (
                <div className="file-main">
                  <div className="file-name">{f.original_name}</div>
                  <div className="file-meta">
                    <span>{f.comment || 'без комментария'}</span>
                    <span>{formatSize(f.size)}</span>
                    <span>загружен {formatDate(f.uploaded_at)}</span>
                    <span>скачан {formatDate(f.last_downloaded_at)}</span>
                  </div>
                </div>
              )}

              <div className="file-actions">
                {editingId === f.id ? (
                  <>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(f.id)}>Сохранить</button>
                    <button type="button" className="btn btn-sm" onClick={() => setEditingId(null)}>Отмена</button>
                  </>
                ) : (
                  <>
                    <a href={f.download_url} className="btn btn-sm">Скачать</a>
                    <button type="button" className="btn btn-sm" onClick={() => startEdit(f)}>Переименовать</button>
                    <button type="button" className="btn btn-sm" onClick={() => copyShareLink(f.share_url)}>Ссылка</button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(f.id)}>Удалить</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default StoragePage;
