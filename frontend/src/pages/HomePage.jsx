import { Link } from 'react-router-dom';

function HomePage() {
  return (
    <div>
      <h1>My Cloud</h1>
      <p>Облачное хранилище файлов: загружайте, скачивайте, переименовывайте и делитесь файлами.</p>
      <nav>
        <Link to="/register">Регистрация</Link>
        {' · '}
        <Link to="/login">Вход</Link>
      </nav>
    </div>
  );
}

export default HomePage;
