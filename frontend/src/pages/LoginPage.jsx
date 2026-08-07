import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { login } from '../store/authSlice';

function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState(null);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await dispatch(login(form)).unwrap();
      navigate('/storage');
    } catch (err) {
      setError(err.detail || 'Не удалось войти');
    }
  };

  return (
    <div className="auth-card">
      <h1>Вход</h1>
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label>
            Логин
            <input name="username" value={form.username} onChange={handleChange} required />
          </label>
        </div>
        <div className="field">
          <label>
            Пароль
            <input type="password" name="password" value={form.password} onChange={handleChange} required />
          </label>
        </div>
        {error && <p className="error">{error}</p>}
        <button type="submit" className="btn btn-primary">Войти</button>
      </form>
    </div>
  );
}

export default LoginPage;
