import { Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function ProtectedRoute({
  children,
  adminOnly = false,
  approvedOnly = false
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <p className="muted center">
        Chargement…
      </p>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/connexion"
        replace
      />
    );
  }

  if (adminOnly && user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  if (approvedOnly && user.role === "admin") {
    return (
      <Navigate
        to="/admin"
        replace
      />
    );
  }

  if (
    approvedOnly &&
    user.status !== "approved"
  ) {
    return (
      <Navigate
        to="/connexion"
        replace
      />
    );
  }

  return children;
}