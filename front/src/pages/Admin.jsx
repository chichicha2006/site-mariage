import { useEffect, useState, useRef } from "react";
import UserDetails from "../components/UserDetails";
import { api } from "../api";

const FILTERS = [
  { key: "pending", label: "En attente" },
  { key: "approved", label: "Validés" },
  { key: "rejected", label: "Refusés" },
  { key: "all", label: "Tous" },
];

const STATUS_LABEL = { pending: "En attente", approved: "Validé", rejected: "Refusé" };

export default function Admin() {
  const [filter, setFilter] = useState("pending");
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0 });
  const [error, setError] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(null);
  const detailsRef = useRef(null);

  const load = async () => {
    try {
      const query = filter === "all" ? "" : `?status=${filter}`;
      const [u, s] = await Promise.all([api(`/admin/users${query}`), api("/admin/stats")]);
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

  const setStatus = async (id, status) => {
    try {
      await api(`/admin/users/${id}/status`, { method: "PATCH", body: { status } });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id, pseudo) => {
    if (!window.confirm(`Supprimer définitivement ${pseudo} ?`)) return;
    try {
      await api(`/admin/users/${id}`, { method: "DELETE" });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="admin-page">
      <h2>Panneau administrateur</h2>
      <div className="stats">
        <div className="card stat">
          <span className="stat-number">{stats.pending}</span>
          <span className="muted">En attente</span>
        </div>
        <div className="card stat">
          <span className="stat-number">{stats.approved}</span>
          <span className="muted">Validés</span>
        </div>
        <div className="card stat">
          <span className="stat-number">{stats.rejected}</span>
          <span className="muted">Refusés</span>
        </div>
      </div>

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

      {error && <p className="alert alert-error">{error}</p>}

      <div className="card table-wrap">
        {users.length === 0 ? (
          <p className="muted center">Aucune demande ici.</p>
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
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.pseudo}</td>
                  <td>{u.prenom}</td>
                  <td>{u.nom}</td>
                  <td>{u.age}</td>
                  <td>{u.email}</td>
                  <td>{new Date(u.created_at).toLocaleDateString("fr-FR")}</td>
                  <td>
                    <span className={`badge badge-${u.status}`}>{STATUS_LABEL[u.status]}</span>
                  </td>
                  <td className="actions">
                    {u.status !== "approved" && (
                      <button className="btn btn-success btn-sm" onClick={() => setStatus(u.id, "approved")}>
                        Valider
                      </button>
                    )}
                    {u.status !== "rejected" && (
                      <button className="btn btn-warn btn-sm" onClick={() => setStatus(u.id, "rejected")}>
                        Refuser
                      </button>
                    )}
                    <button className="btn btn-danger btn-sm" onClick={() => remove(u.id, u.pseudo)}>
                      Supprimer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}