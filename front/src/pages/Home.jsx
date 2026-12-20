import { Link } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Home() {
  const { user } = useAuth();

  return (
    <section className="hero">

      <h1>
        Bienvenue sur{" "}
        <span className="accent">
          MonSite
        </span>
      </h1>

      <p className="muted">
        Rejoins la communauté.
        Ton inscription est validée par notre équipe.
      </p>

      {!user ? (
        <div className="hero-actions">

          <Link
            to="/inscription"
            className="btn btn-primary"
          >
            Créer un compte
          </Link>

          <Link
            to="/connexion"
            className="btn btn-ghost"
          >
            Se connecter
          </Link>

        </div>
      ) : (
        <div className="hero-actions">

          <Link
            to={
              user.role === "admin"
                ? "/admin"
                : "/espace-membre"
            }
            className="btn btn-primary"
          >
            Accéder à mon espace
          </Link>

        </div>
      )}

    </section>
  );
}