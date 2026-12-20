import { Link } from "react-router-dom";

export default function Pending() {
  return (
    <div className="card form-card center">

      <h2>Inscription en attente</h2>

      <p className="muted">
        Votre demande doit être examinée par un
        administrateur.

        Vous pourrez vous connecter à votre
        espace membre uniquement après validation.
      </p>

      <Link
        to="/connexion"
        className="btn btn-primary btn-block"
      >
        Se connecter
      </Link>

      <Link
        to="/"
        className="btn btn-ghost btn-block"
      >
        Retour à l'accueil
      </Link>

    </div>
  );
}