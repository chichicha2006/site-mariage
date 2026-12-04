import { useEffect } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Pending() {
  const { user, refresh } = useAuth();

  // Revérifie le statut à l'ouverture de la page
  useEffect(() => {
    refresh();
  }, []);

  if (user.role === "admin") return <Navigate to="/admin" replace />;
  if (user.status === "approved") return <Navigate to="/profil" replace />;

  const rejected = user.status === "rejected";

  return (
    <div className="card form-card center">
      <div className={`status-icon ${rejected ? "bad" : "wait"}`}>{rejected ? "✕" : "⏳"}</div>
      <h2>{rejected ? "Demande refusée" : "En attente de validation"}</h2>
      <p className="muted">
        {rejected
          ? "Ton inscription n'a pas été acceptée par l'administrateur."
          : `Merci ${user.prenom} ! Ta demande a bien été envoyée. Tu pourras accéder à ton profil dès qu'un administrateur l'aura validée.`}
      </p>
      {!rejected && (
        <button className="btn btn-ghost" onClick={refresh}>
          Actualiser mon statut
        </button>
      )}
    </div>
  );
}