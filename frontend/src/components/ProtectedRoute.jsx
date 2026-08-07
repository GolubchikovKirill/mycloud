import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

function ProtectedRoute({ children, adminOnly = false }) {
  const { user, status } = useSelector((state) => state.auth);

  if (status !== 'ready') return null;
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !user.is_admin) return <Navigate to="/storage" replace />;

  return children;
}

export default ProtectedRoute;
