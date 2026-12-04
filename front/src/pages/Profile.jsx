import { useAuth } from "../AuthContext";

export default function Profile() {
  const { user } = useAuth();
  const initials = `${user.prenom[0]}${user.nom[0]}`.toUpperCase();

  return (
    <div className="card profile-card">
      <div className="avatar">{initials}</div>
      <h2>{user.pseudo}</h2>
      <span className="badge badge-approved">Compte validé</span>

      <dl className="info-list">
        <div>
          <dt>Prénom</dt>
          <dd>{user.prenom}</dd>
        </div>
        <div>
          <dt>Nom</dt>
          <dd>{user.nom}</dd>
        </div>
        <div>
          <dt>Âge</dt>
          <dd>{user.age} ans</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{user.email}</dd>
        </div>
        <div>
          <dt>Membre depuis</dt>
          <dd>{new Date(user.created_at).toLocaleDateString("fr-FR")}</dd>
        </div>
      </dl>
    </div>
  );
}