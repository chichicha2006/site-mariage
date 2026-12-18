import { useEffect, useState, useRef } from "react";
import { api } from "../api";
import UserDetails from "../components/UserDetails";

const FILTERS = [
  { key: "pending", label: "En attente" },
  { key: "approved", label: "Validés" },
  { key: "rejected", label: "Refusés" },
  { key: "all", label: "Tous" },
];

const STATUS_LABEL = {
  pending: "En attente",
  approved: "Validé",
  rejected: "Refusé"
};

export default function Admin() {

  const [filter, setFilter] = useState("pending");
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0
  });

  const [error, setError] = useState("");

  // Gestion des détails
  const [selectedUser, setSelectedUser] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(null);
  const detailsRef = useRef(null);

  // Charger les utilisateurs et les statistiques
  const load = async () => {
    try {
      const query = filter === "all" ? "" : `?status=${filter}`;

      const [u, s] = await Promise.all([
        api(`/admin/users${query}`),
        api("/admin/stats")
      ]);

      setUsers(u.users);
      setStats(s.stats);
      setError("");

    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
  }, [filter]);

  // Valider ou refuser un utilisateur
  const setStatus = async (id, status) => {
    try {
      await api(`/admin/users/${id}/status`, {
        method: "PATCH",
        body: { status }
      });

      load();

    } catch (err) {
      setError(err.message);
    }
  };

  // Consulter le dossier complet
  const openDetails = async (id) => {
    setLoadingDetails(id);
    setError("");

    try {
      const data = await api(`/admin/users/${id}`);

      setSelectedUser(data.user);
      detailsRef.current?.showModal();

    } catch (err) {
      setError(err.message);

    } finally {
      setLoadingDetails(null);
    }
  };

  // Supprimer un utilisateur
  const remove = async (id, pseudo) => {
    if (!window.confirm(`Supprimer définitivement ${pseudo} ?`)) {
      return;
    }

    try {
      await api(`/admin/users/${id}`, {
        method: "DELETE"
      });

      load();

    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="admin-page">

      <h2>Panneau administrateur</h2>

      {/* Statistiques */}
      <div className="stats">

        <div className="card stat">
          <span className="stat-number">
            {stats.pending}
          </span>
          <span className="muted">En attente</span>
        </div>

        <div className="card stat">
          <span className="stat-number">
            {stats.approved}
          </span>
          <span className="muted">Validés</span>
        </div>

        <div className="card stat">
          <span className="stat-number">
            {stats.rejected}
          </span>
          <span className="muted">Refusés</span>
        </div>

      </div>

      {/* Filtres */}
      <div className="tabs">

        {FILTERS.map((f) => (
          <button
            key={f.key}
            className={`tab ${filter === f.key ? "active" : ""}`}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </button>
        ))}

      </div>

      {/* Messages d'erreur */}
      {error && (
        <p className="alert alert-error">
          {error}
        </p>
      )}

      {/* Tableau des utilisateurs */}
      <div className="card table-wrap">

        {users.length === 0 ? (

          <p className="muted center">
            Aucune demande ici.
          </p>

        ) : (

          <table>

            <thead>
              <tr>
                <th>Pseudo</th>
                <th>Prénom</th>
                <th>Nom</th>
                <th>Âge</th>
                <th>Email</th>
                <th>Date</th>
                <th>Statut</th>
                <th>Actions</th>
                <th>Voir</th>
              </tr>
            </thead>

            <tbody>

              {users.map((u) => (

                <tr key={u.id}>

                  <td data-label="Pseudo">
                    {u.pseudo}
                  </td>

                  <td data-label="Prénom">
                    {u.prenom}
                  </td>

                  <td data-label="Nom">
                    {u.nom}
                  </td>

                  <td data-label="Âge">
                    {u.age}
                  </td>

                  <td data-label="Email">
                    {u.email}
                  </td>

                  <td data-label="Date">
                    {new Date(u.created_at).toLocaleDateString("fr-FR")}
                  </td>

                  <td data-label="Statut">
                    <span className={`badge badge-${u.status}`}>
                      {STATUS_LABEL[u.status]}
                    </span>
                  </td>

                  <td data-label="Actions">

                    <div className="actions">

                      {u.status !== "approved" && (
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => setStatus(u.id, "approved")}
                        >
                          Valider
                        </button>
                      )}

                      {u.status !== "rejected" && (
                        <button
                          className="btn btn-warn btn-sm"
                          onClick={() => setStatus(u.id, "rejected")}
                        >
                          Refuser
                        </button>
                      )}

                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => remove(u.id, u.pseudo)}
                      >
                        Supprimer
                      </button>

                    </div>

                  </td>

                  <td data-label="Voir">

                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => openDetails(u.id)}
                      disabled={loadingDetails !== null}
                    >
                      {loadingDetails === u.id
                        ? "Chargement..."
                        : "Détails"}
                    </button>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        )}

      </div>

      {/* Fenêtre des détails utilisateur */}
      <dialog
        ref={detailsRef}
        className="details-modal"
        onClose={() => setSelectedUser(null)}
        aria-labelledby="details-title"
      >

        {selectedUser && (

          <>
            <div className="details-header">

              <h2 id="details-title">
                Dossier de {selectedUser.prenom}
              </h2>

              <button
                className="btn btn-ghost btn-sm"
                onClick={() => detailsRef.current?.close()}
              >
                Fermer
              </button>

            </div>

            <UserDetails user={selectedUser} />

          </>

        )}

      </dialog>

    </div>
  );
}