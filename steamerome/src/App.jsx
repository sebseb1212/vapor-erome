import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './pages/auth/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Home from './pages/public/Home.jsx';
import Catalog from './pages/public/Catalog.jsx';
import Sagas from './pages/public/Sagas.jsx';
import GameDetail from './pages/public/GameDetail.jsx';
import AuthPage from './pages/auth/AuthPage.jsx';
import Profile from './pages/profile/Profile.jsx';
import Admin from './pages/admin/Admin.jsx';
import Forum from './pages/public/Forum.jsx';

function Protected({ children, admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container section muted">Comprobando sesión...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return <Routes><Route element={<Layout />}>
    <Route path="/" element={<Home />} />
    <Route path="/catalogo" element={<Catalog />} />
    <Route path="/foro" element={<Forum />} />
    <Route path="/sagas" element={<Sagas />} />
    <Route path="/juegos/:id" element={<GameDetail />} />
    <Route path="/login" element={<AuthPage key="login" mode="login" />} />
    <Route path="/registro" element={<AuthPage key="register" mode="register" />} />
    <Route path="/perfil" element={<Protected><Profile /></Protected>} />
    <Route path="/favoritos" element={<Protected><Profile favoritesOnly /></Protected>} />
    <Route path="/admin" element={<Protected admin><Admin /></Protected>} />
    <Route path="*" element={<section className="container section"><h1>Página no encontrada</h1><a href="/">Volver al inicio</a></section>} />
  </Route></Routes>;
}