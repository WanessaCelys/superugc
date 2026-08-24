import { BrowserRouter, Routes, Route } from 'react-router-dom';
import CatalogPage from './pages/CatalogPage';
import LoginPage from './pages/LoginPage';
import ExpiredAccessPage from './pages/ExpiredAccessPage';
import ProfilePage from './pages/ProfilePage';
import AvatarPage from './pages/AvatarPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<CatalogPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/acesso-expirado" element={<ExpiredAccessPage />} />
        <Route path="/perfil" element={<ProfilePage />} />
        <Route path="/avatar/:id" element={<AvatarPage />} />
      </Routes>
    </BrowserRouter>
  );
}



