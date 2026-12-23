// page principale pour découvrir les profil des membr

import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { api } from "../../api";

import DiscoverFilters, {
  EMPTY_FILTERS
} from "../../components/member/DiscoverFilters";

import ProfileCard from "../../components/member/ProfileCard";
import MemberIcon from "../../components/member/MemberIcon";

import "./discover.css";


// RECUPERER LES FILTRES DEPUIS L'URL

function readFilters(params) {

  return Object.fromEntries(

    Object.keys(EMPTY_FILTERS).map(key => [
      key,
      params.get(key) || ""
    ])

  );

}


// FILTRES AVANCES

const ADVANCED_FIELDS = [
  "tailleMin",
  "tailleMax",
  "nombreEnfants",
  "statutProfessionnel",
  "minhaj",
  "accepteEnfants",
  "acceptePolygamie",
  "langues"
];


export default function Discover() {

  const [searchParams, setSearchParams] =
    useSearchParams();

  const query = searchParams.toString();

  const [filters, setFilters] = useState(
    () => readFilters(searchParams)
  );

  const [showAdvanced, setShowAdvanced] =
    useState(() =>
      ADVANCED_FIELDS.some(field =>
        Boolean(searchParams.get(field))
      )
    );

  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [formError, setFormError] = useState("");

  const [retry, setRetry] = useState(0);


  // SYNCHRONISER LES FILTRES AVEC L'URL

  useEffect(() => {

    setFilters(
      readFilters(new URLSearchParams(query))
    );

  }, [query]);


  // RECUPERATION DES PROFILS

  useEffect(() => {

    let cancelled = false;

    const loadMembers = async () => {

      setLoading(true);
      setError("");
      setResult(null);

      try {

        const data = await api(
          `/members${query ? `?${query}` : ""}`
        );

        if (!cancelled) {
          setResult(data);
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

    loadMembers();

    return () => {
      cancelled = true;
    };

  }, [query, retry]);


  // APPLIQUER LES FILTRES

  const handleSearch = e => {

    e.preventDefault();

    setFormError("");

    if (
      filters.ageMin &&
      filters.ageMax &&
      Number(filters.ageMin) >
      Number(filters.ageMax)
    ) {
      setFormError(
        "L'âge minimum ne peut pas dépasser l'âge maximum."
      );

      return;
    }


    if (
      filters.tailleMin &&
      filters.tailleMax &&
      Number(filters.tailleMin) >
      Number(filters.tailleMax)
    ) {
      setFormError(
        "La taille minimum ne peut pas dépasser la taille maximum."
      );

      return;
    }


    const params = new URLSearchParams();

    Object.entries(filters).forEach(
      ([key, value]) => {

        const cleaned = value.trim();

        if (cleaned !== "") {
          params.set(key, cleaned);
        }

      }
    );

    params.set("page", "1");

    setSearchParams(params);

    // Relancer aussi une recherche identique
    if (params.toString() === query) {
      setRetry(previous => previous + 1);
    }

  };


  // REINITIALISER

  const handleReset = () => {

    setFilters({ ...EMPTY_FILTERS });
    setFormError("");
    setSearchParams(new URLSearchParams());

    if (!query) {
      setRetry(previous => previous + 1);
    }

  };


  // CHANGER DE PAGE

  const changePage = page => {

    const params = new URLSearchParams(query);

    params.set("page", String(page));

    setSearchParams(params);

  };


  // CONSERVER LES FILTRES AU RETOUR D'UN PROFIL

  const currentPath =
    "/espace-membre/decouvrir" +
    (query ? `?${query}` : "");


  const members = result?.members || [];

  const total = result?.total || 0;


  return (

    <section className="discover-page">

      {/* TITRE */}

      <header className="discover-heading">

        <h1>Découvrir</h1>

        <p>
          Découvrez les profils correspondant à
          vos critères de recherche.
        </p>

      </header>


      {/* FILTRES */}

      <DiscoverFilters
        filters={filters}
        onChange={setFilters}
        onSubmit={handleSearch}
        onReset={handleReset}
        showAdvanced={showAdvanced}
        onToggleAdvanced={() =>
          setShowAdvanced(previous => !previous)
        }
        loading={loading}
      />


      {/* ERREUR DE FILTRAGE */}

      {formError && (

        <p
          className="discover-error"
          role="alert"
        >
          {formError}
        </p>

      )}


      {/* CHARGEMENT */}

      {loading && (

        <div
          className="discover-empty"
          role="status"
        >

          <div className="discover-spinner" />

          <p>Chargement des profils...</p>

        </div>

      )}


      {/* ERREUR DE L'API */}

      {!loading && error && (

        <div
          className="discover-empty"
          role="alert"
        >

          <MemberIcon
            name="help"
            size={40}
          />

          <h3>Impossible de charger les profils</h3>

          <p>{error}</p>

          <button
            type="button"
            className="discover-button discover-button-primary"
            onClick={() =>
              setRetry(previous => previous + 1)
            }
          >
            Réessayer
          </button>

        </div>

      )}


      {/* RESULTATS */}

      {!loading && !error && result && (

        <div className="discover-results">

          <header className="discover-results-heading">

            <h2>
              {total} profil{total !== 1 ? "s" : ""}
              {" "}disponible{total !== 1 ? "s" : ""}
            </h2>

            {result.totalPages > 1 && (

              <span>
                Page {result.page} sur {result.totalPages}
              </span>

            )}

          </header>


          {/* AUCUN PROFIL */}

          {members.length === 0 ? (

            <div className="discover-empty">

              <MemberIcon
                name="users"
                size={45}
              />

              <h3>Aucun profil trouvé</h3>

              <p>
                Modifiez vos critères pour élargir
                votre recherche.
              </p>

              <button
                type="button"
                className="discover-button discover-button-secondary"
                onClick={handleReset}
              >
                Réinitialiser les filtres
              </button>

            </div>

          ) : (

            <div className="discover-profile-grid">

              {members.map(member => (

                <ProfileCard
                  key={member.id}
                  member={member}
                  from={currentPath}
                />

              ))}

            </div>

          )}


          {/* PAGINATION */}

          {result.totalPages > 1 && (

            <nav
              className="discover-pagination"
              aria-label="Pagination des profils"
            >

              <button
                type="button"
                className="discover-button discover-button-secondary"
                disabled={result.page <= 1}
                onClick={() =>
                  changePage(result.page - 1)
                }
              >
                Précédent
              </button>

              <span>
                {result.page} / {result.totalPages}
              </span>

              <button
                type="button"
                className="discover-button discover-button-primary"
                disabled={
                  result.page >= result.totalPages
                }
                onClick={() =>
                  changePage(result.page + 1)
                }
              >
                Suivant
              </button>

            </nav>

          )}

        </div>

      )}

    </section>

  );

}
