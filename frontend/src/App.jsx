import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/HomePage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import StoragePage from './pages/StoragePage';
import AdminPage from './pages/AdminPage';
import { fetchMe } from './store/authSlice';
import { api } from './api/client';

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    api.get('/accounts/csrf/').catch(() => {});
    dispatch(fetchMe());
  }, [dispatch]);

  return (
    <>
      <NavBar />
      <main>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/storage"
            element={(
              <ProtectedRoute>
                <StoragePage />
              </ProtectedRoute>
            )}
          />
          <Route
            path="/admin"
            element={(
              <ProtectedRoute adminOnly>
                <AdminPage />
              </ProtectedRoute>
            )}
          />
        </Routes>
      </main>
    </>
  );
}

export default App;
