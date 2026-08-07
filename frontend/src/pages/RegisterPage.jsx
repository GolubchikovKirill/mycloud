import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { register } from '../store/authSlice';

const USERNAME_REGEX = /^[A-Za-z][A-Za-z0-9]{3,19}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{6,}$/;

function validate(form) {
  const errors = {};
  if (!USERNAME_REGEX.test(form.username)) {
    errors.username = 'Логин: только латинские буквы и цифры, первый символ — буква, длина 4-20 символов.';
  }
  if (!EMAIL_REGEX.test(form.email)) {
    errors.email = 'Введите корректный email.';
  }
  if (!PASSWORD_REGEX.test(form.password)) {
    errors.password = 'Пароль: минимум 6 символов, одна заглавная буква, одна цифра, один спецсимвол.';
  }
  return errors;
}

function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', full_name: '', password: '' });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validate(form);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }
    setErrors({});
    try {
      await dispatch(register(form)).unwrap();
      navigate('/login');
    } catch (err) {
      const fieldErrors = Object.fromEntries(
        Object.entries(err).map(([field, messages]) => [field, Array.isArray(messages) ? messages[0] : messages])
      );
      setErrors(fieldErrors);
    }
  };

  return (
    <div className="auth-card">
      <h1>Регистрация</h1>
      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label>
            Логин
            <input name="username" value={form.username} onChange={handleChange} required />
          </label>
          {errors.username && <p className="error">{errors.username}</p>}
        </div>
        <div className="field">
          <label>
            Полное имя
            <input name="full_name" value={form.full_name} onChange={handleChange} />
          </label>
        </div>
        <div className="field">
          <label>
            Email
            <input name="email" value={form.email} onChange={handleChange} required />
          </label>
          {errors.email && <p className="error">{errors.email}</p>}
        </div>
        <div className="field">
          <label>
            Пароль
            <input type="password" name="password" value={form.password} onChange={handleChange} required />
          </label>
          {errors.password && <p className="error">{errors.password}</p>}
        </div>
        {errors.detail && <p className="error">{errors.detail}</p>}
        <button type="submit" className="btn btn-primary">Зарегистрироваться</button>
      </form>
      <p style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </div>
  );
}

export default RegisterPage;
