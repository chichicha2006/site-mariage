
import { useEffect, useState } from "react";

import {
  Link,
  useParams,
  useLocation
} from "react-router-dom";

import { api } from "../../api";

import MemberIcon
  from "../../components/member/MemberIcon";

import ExchangeRequestPanel
  from "../../components/member/ExchangeRequestPanel";

import "./discover.css";


// FORMATAGE DES VALEURS

function formatValue(value) {

  if (typeof value === "boolean") {
    return value ? "Oui" : "Non";
  }

  if (Array.isArray(value)) {

    return value.length > 0
      ? value.join(", ")
      : "Non renseigné";

  }

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Non renseigné";
  }

  return value;

}


// COMPOSANT D'INFORMATION

function Information({ label, value }) {

  return (

    <div className="member-profile-information">

      <dt>{label}</dt>

      <dd>{formatValue(value)}</dd>

    </div>

  );

}


// SECTION DU PROFIL

function ProfileSection({ title, children }) {

  return (

    <section className="member-profile-section">

      <h2>{title}</h2>

      <dl className="member-profile-info-grid">

        {children}

      </dl>

    </section>

  );

}


// PROFIL DETAILLE

export default function MemberProfile() {

  const { id } = useParams();

  const location = useLocation();

  const [member, setMember] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");


  // PAGE DE RETOUR

  const from = location.state?.from;

  const allowedPaths = [
    "/espace-membre/decouvrir",
    "/espace-membre/demandes"
  ];


  const backPath =

    typeof from === "string" &&

    allowedPaths.some(path =>

      from === path ||
      from.startsWith(`${path}?`)

    )

      ? from

      : "/espace-membre/decouvrir";


  const fromRequests =
    backPath.startsWith(
      "/espace-membre/demandes"
    );


  // CHARGEMENT DU PROFIL

  useEffect(() => {

    let cancelled = false;

    const loadProfile = async () => {

      setLoading(true);
      setError("");
      setMember(null);

      try {

        const data = await api(

          `/members/${encodeURIComponent(id)}`

        );

        if (!cancelled) {
          setMember(data.member);
        }

      } catch (err) {

        if (!cancelled) {
          setError(err.message);
        }

      } finally {

        if (!cancelled) {
          setLoading(false);
        }

      }

    };

    loadProfile();

    return () => {
      cancelled = true;
    };

  }, [id]);


  return (

    <section className="discover-page">

      {/* RETOUR */}

      <Link
        to={backPath}
        className="discover-back"
      >

        <span className="discover-back-arrow">

          <MemberIcon
            name="right"
            size={18}
          />

        </span>

        {fromRequests

          ? "Retour aux demandes"

          : "Retour aux profils"}

      </Link>


      {/* CHARGEMENT */}

      {loading && (

        <div
          className="discover-empty"
          role="status"
        >

          <div className="discover-spinner" />

          <p>Chargement du profil...</p>

        </div>

      )}


      {/* ERREUR */}

      {!loading && error && (

        <div
          className="discover-empty"
          role="alert"
        >

          <MemberIcon name="help" size={40} />

          <h3>Profil indisponible</h3>

          <p>{error}</p>

        </div>

      )}


      {/* PROFIL DETAILLE */}

      {!loading && !error && member && (

        <>

          {/* EN-TETE */}

          <header className="member-profile-header">

            <div className="member-profile-avatar">

              {member.pseudo
                ?.charAt(0)
                .toUpperCase() || "M"}

            </div>


            <div className="member-profile-identity">

              <h1>{member.pseudo}</h1>

              <p>

                {member.age} ans

                {" · "}

                {[member.ville, member.pays]
                  .filter(Boolean)
                  .join(", ")}

              </p>

              <span className="discover-civil-status">

                {formatValue(member.statutCivil)}

              </span>

            </div>

          </header>


          {/* DEMANDE D'ECHANGE */}

          <ExchangeRequestPanel
            key={member.id}
            memberId={member.id}
          />


          {/* INFORMATIONS GENERALES */}

          <ProfileSection title="Informations générales">

            <Information
              label="Sexe"
              value={member.sexe}
            />

            <Information
              label="Âge"
              value={`${member.age} ans`}
            />

            <Information
              label="Pays"
              value={member.pays}
            />

            <Information
              label="Ville"
              value={member.ville}
            />

            <Information
              label="Taille"
              value={
                member.taille != null
                  ? `${member.taille} cm`
                  : null
              }
            />

            <Information
              label="Statut civil"
              value={member.statutCivil}
            />

            <Information
              label="Nombre d'enfants"
              value={member.nombreEnfants}
            />

            <Information
              label="Statut professionnel"
              value={member.statutProfessionnel}
            />

            <Information
              label="Langues"
              value={member.langues}
            />

          </ProfileSection>


          {/* RELIGION */}

          <ProfileSection title="Religion et pratique">

            <Information
              label="Minhaj"
              value={member.minhaj}
            />

            <Information
              label="Tenue vestimentaire"
              value={member.tenueVestimentaire}
            />

            <Information
              label="Apprentissage religieux"
              value={member.apprentissageReligieux}
            />

          </ProfileSection>


          {/* CRITERES MATRIMONIAUX */}

          <ProfileSection title="Critères matrimoniaux">

            <Information
              label="Accepte les enfants"
              value={member.accepteEnfants}
            />

            <Information
              label="Accepte la polygamie"
              value={member.acceptePolygamie}
            />

          </ProfileSection>


          {/* PRESENTATION */}

          <ProfileSection title="Présentation">

            <Information
              label="Personnalité"
              value={member.personnalite}
            />

            <Information
              label="Projets"
              value={member.projets}
            />

            <Information
              label="Profil recherché"
              value={member.profilRecherche}
            />

            <Information
              label="Critères rédhibitoires"
              value={member.criteresRedhibitoires}
            />

          </ProfileSection>

        </>

      )}

    </section>

  );

}
