import {
  Link,
  NavLink,
  useNavigate
} from "react-router-dom";

import { useAuth } from "../AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="navbar">

      <div className="navbar-inner">

        <Link to="/" className="logo">
          Mon<span>Site</span>
        </Link>

        <nav className="nav-links">

          {!user && (
            <>
              <NavLink to="/connexion">
                Connexion
              </NavLink>

              <Link
                to="/inscription"
                className="btn btn-primary btn-sm"
              >
                Inscription
              </Link>
            </>
          )}

          {user && user.role === "admin" && (
            <NavLink to="/admin">
              Panneau admin
            </NavLink>
          )}

          {user &&
            user.role !== "admin" &&
            user.status === "approved" && (
              <NavLink to="/espace-membre">
                Mon espace
              </NavLink>
            )
          }

          {user &&
            user.role !== "admin" &&
            user.status !== "approved" && (
              <NavLink to="/attente">
                Mon compte
              </NavLink>
            )
          }

          {user && (
            <button
              className="btn btn-ghost btn-sm"
              onClick={handleLogout}
            >
              Déconnexion
            </button>
          )}

        </nav>
      </div>
    </header>
  );
}