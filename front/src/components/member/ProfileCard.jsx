// petite carte des 5 infos princip 
import { Link } from "react-router-dom";
import MemberIcon from "./MemberIcon";

export default function ProfileCard({
  member,
  from
}) {

  const initial =
    member.pseudo?.charAt(0).toUpperCase() || "M";

  const location = [
    member.ville,
    member.pays
  ].filter(Boolean).join(", ");


  return (

    <article className="discover-profile-card">

      {/* HAUT DE LA CARTE */}

      <div className="discover-card-cover">

        <div
          className="discover-card-avatar"
          aria-hidden="true"
        >
          {initial}
        </div>

      </div>


      {/* INFORMATIONS */}

      <div className="discover-card-body">

        <h3>{member.pseudo}</h3>

        <p className="discover-card-age">
          {member.age !== null &&
           member.age !== undefined
            ? `${member.age} ans`
            : "Âge non renseigné"}
        </p>

        <p className="discover-card-location">
          {location || "Lieu non renseigné"}
        </p>

        <span className="discover-civil-status">
          {member.statutCivil || "Non renseigné"}
        </span>

        {/* DEMANDE DEJA REFUSEE */}
        {member.rejectedByMe && (

          <p className="discover-rejected-note">
            Vous avez déjà refusé sa demande.
          </p>

        )}

        {/* VOIR LE PROFIL */}

        <Link
          to={
            `/espace-membre/decouvrir/${member.id}`
          }
          state={{ from }}
          className="discover-button discover-button-primary discover-card-link"
        >

          Voir le profil

          <MemberIcon name="right" size={16} />

        </Link>

      </div>

    </article>

  );
}
