// src/App.jsx

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login     from "./pages/Login";
import Register  from "./pages/Register";
import Home      from "./pages/Home";
import Admin     from "./pages/Admin";
import Upload    from "./pages/Upload";
import Forbidden from "./pages/Forbidden";

// Any logged-in user
const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
};

// Guest only
const PublicRoute = ({ children }) => {
  const { user } = useAuth();
  return !user ? children : <Navigate to="/" replace />;
};

// admin role only
const AdminRoute = ({ children }) => {
  const { user, isAdmin } = useAuth();
  if (!user)    return <Navigate to="/login"     replace />;
  if (!isAdmin) return <Navigate to="/forbidden" replace />;
  return children;
};

// admin OR author role
const AuthorRoute = ({ children }) => {
  const { user, isAuthor } = useAuth();
  if (!user)     return <Navigate to="/login"     replace />;
  if (!isAuthor) return <Navigate to="/forbidden" replace />;
  return children;
};

const AppRoutes = () => (
  <Routes>
    <Route path="/login"     element={<PublicRoute><Login /></PublicRoute>} />
    <Route path="/register"  element={<PublicRoute><Register /></PublicRoute>} />
    <Route path="/"          element={<ProtectedRoute><Home /></ProtectedRoute>} />
    <Route path="/upload"    element={<AuthorRoute><Upload /></AuthorRoute>} />
    <Route path="/admin"     element={<AdminRoute><Admin /></AdminRoute>} />
    <Route path="/forbidden" element={<Forbidden />} />
    <Route path="*"          element={<Navigate to="/" replace />} />
  </Routes>
);

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
