const formatDate = (value) => {
  if (!value) return "Non renseigné";

  const date = new Date(value);

  return isNaN(date.getTime())
    ? "Non renseigné"
    : date.toLocaleDateString("fr-FR", { timeZone: "UTC" });
};

const formatBoolean = (value) => {
  if (value === true) return "Oui";
  if (value === false) return "Non";
  return "Non renseigné";
};

const formatValue = (value) => {
  if (Array.isArray(value)) {
    return value.length ? value.join(", ") : "Non renseigné";
  }

  if (value === undefined || value === null || value === "") {
    return "Non renseigné";
  }

  return value;
};

function DetailSection({ title, fields }) {
  return (
    <section className="details-section">

      <h3>{title}</h3>

      <dl className="details-grid">

        {fields.map(([label, value, fullWidth]) => (
          <div
            key={label}
            className={fullWidth ? "detail-full" : ""}
          >
            <dt>{label}</dt>
            <dd>{formatValue(value)}</dd>
          </div>
        ))}

      </dl>

    </section>
  );
}

export default function UserDetails({ user }) {

  return (
    <div className="user-details">

      <DetailSection
        title="Informations personnelles"
        fields={[
          ["Pseudo", user.pseudo],
          ["Prénom", user.prenom],
          ["Nom", user.nom],
          ["Âge", user.age != null ? `${user.age} ans` : null],
          ["Date de naissance", formatDate(user.dateNaissance)],
          ["Sexe", user.sexe],
          ["Taille", user.taille != null ? `${user.taille} cm` : null],
          ["Téléphone WhatsApp", user.whatsapp],
          ["Adresse e-mail", user.email],
          ["Pays de résidence", user.pays],
          ["Ville", user.ville],
          ["Date d'inscription", formatDate(user.created_at)]
        ]}
      />

      <DetailSection
        title="Situation personnelle"
        fields={[
          ["Statut civil", user.statutCivil],
          ["Nombre d'enfants", user.nombreEnfants],
          ["Statut professionnel", user.statutProfessionnel],
          ["Langues parlées", user.langues]
        ]}
      />

      <DetailSection
        title="Religion et pratique"
        fields={[
          ["Minhaj", user.minhaj],
          ["Tenue vestimentaire", user.tenueVestimentaire, true],
          ["Apprentissage religieux", user.apprentissageReligieux, true]
        ]}
      />

      <DetailSection
        title="Personnalité et projets"
        fields={[
          ["Personnalité", user.personnalite, true],
          ["Projets", user.projets, true]
        ]}
      />

      <DetailSection
        title="Recherche matrimoniale"
        fields={[
          ["Accepte la polygamie", formatBoolean(user.acceptePolygamie)],
          ["Accepte les enfants", formatBoolean(user.accepteEnfants)],
          ["Profil recherché", user.profilRecherche, true],
          ["Critères rédhibitoires", user.criteresRedhibitoires, true]
        ]}
      />

    </div>
  );
}