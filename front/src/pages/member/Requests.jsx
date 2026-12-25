
// affiche les dmd recu , envoyer, + leur statuts
import { useEffect, useState } from "react";

import {
  Link,
  useSearchParams
} from "react-router-dom";

import { api } from "../../api";

import MemberIcon
  from "../../components/member/MemberIcon";

import {
  RequestStatus,
  RequestActions,
  REQUEST_STATUSES,
  formatRequestDate
} from "../../components/member/ExchangeRequestPanel";

import "./requests.css";


// CARTE D'UNE DEMANDE

function RequestCard({
  request,
  onAction,
  busy,
  from
}) {

  const member = request.member;

  const initial =
    member?.pseudo
      ?.charAt(0)
      .toUpperCase() || "?";


  return (

    <article className="exchange-card">

      {/* IDENTITE ET STATUT */}

      <div className="exchange-card-header">

        <div
          className="exchange-avatar"
          aria-hidden="true"
        >
          {initial}
        </div>

        <div className="exchange-card-identity">

          <h3>
            {member?.pseudo || "Membre indisponible"}
          </h3>

          {member && (

            <p>

              {member.age} ans

              {" · "}

              {[member.ville, member.pays]
                .filter(Boolean)
                .join(", ")}

            </p>

          )}

          <small>

            Demande du{" "}

            {formatRequestDate(
              request.requestedAt
            )}

          </small>

        </div>


        <RequestStatus
          status={request.status}
        />

      </div>


      {/* DATE DE REPONSE */}

      {request.respondedAt && (

        <p className="exchange-card-date">

          Mise à jour le{" "}

          {formatRequestDate(
            request.respondedAt
          )}

        </p>

      )}


      {/* DELAI APRES REFUS */}

      {request.status === "rejected" &&
       !request.canSend &&
       request.retryAt &&
       member && (

        <p className="exchange-retry">

          Nouvelle demande possible le{" "}

          {formatRequestDate(
            request.retryAt
          )}

        </p>

      )}


      {/* ACTIONS */}

      <div className="exchange-card-actions">

        {member && (

          <Link
            to={
              `/espace-membre/decouvrir/${member.id}`
            }
            state={{ from }}
            className="exchange-btn exchange-btn-secondary"
          >
            Voir le profil
          </Link>

        )}


        <RequestActions
          request={request}
          busy={busy}
          onAction={action =>
            onAction(request.id, action)
          }
        />

      </div>

    </article>

  );

}


// PAGE MES DEMANDES

export default function Requests() {

  const [params, setParams] = useSearchParams();


  const direction =
    params.get("direction") === "sent"

      ? "sent"

      : "received";


  const requestedStatus =
    params.get("status") || "";


  const status =
    Object.hasOwn(
      REQUEST_STATUSES,
      requestedStatus
    )

      ? requestedStatus

      : "";


  const requestedPage =
    Number(params.get("page") || 1);


  const page =
    Number.isSafeInteger(requestedPage) &&
    requestedPage >= 1 &&
    requestedPage <= 100000

      ? requestedPage

      : 1;


  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [busy, setBusy] = useState(null);

  const [error, setError] = useState("");

  const [actionError, setActionError] =
    useState("");

  const [message, setMessage] = useState("");

  const [revision, setRevision] = useState(0);


  // MODIFIER LES PARAMETRES DE RECHERCHE

  function updateParams(
    nextDirection,
    nextStatus,
    nextPage = 1
  ) {

    const next = new URLSearchParams();

    next.set("direction", nextDirection);

    if (nextStatus) {
      next.set("status", nextStatus);
    }

    next.set("page", String(nextPage));

    setParams(next);

  }


  // CHARGEMENT DES DEMANDES

  useEffect(() => {

    let cancelled = false;

    async function loadRequests() {

      setLoading(true);
      setError("");

      try {

        const query = new URLSearchParams({
          direction,
          page: String(page)
        });


        if (status) {
          query.set("status", status);
        }


        const result = await api(
          `/exchange-requests?${query}`
        );

        if (!cancelled) {
          setData(result);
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

    }

    loadRequests();

    return () => {
      cancelled = true;
    };

  }, [direction, status, page, revision]);


  // ACTUALISER AU RETOUR SUR LA FENETRE

  useEffect(() => {

    const refresh = () => {
      setRevision(value => value + 1);
    };

    window.addEventListener("focus", refresh);

    return () => {
      window.removeEventListener(
        "focus",
        refresh
      );
    };

  }, []);


  // MODIFIER UNE DEMANDE

  async function handleAction(id, action) {

    if (busy) return;

    setBusy(id);
    setMessage("");
    setActionError("");

    try {

      const result = await api(
        `/exchange-requests/${id}`,

        {
          method: "PATCH",
          body: { action }
        }
      );

      setMessage(result.message);

      if (status && page > 1) {

        updateParams(direction, status, 1);

      }

    } catch (err) {

      setActionError(err.message);

    } finally {

      setBusy(null);

      setRevision(value => value + 1);

    }

  }


  const requests = data?.requests || [];

  const counts = data?.counts;

  const query = params.toString();

  const currentPath =
    "/espace-membre/demandes" +
    (query ? `?${query}` : "");


  return (

    <section className="exchange-page">

      {/* TITRE */}

      <header className="exchange-page-heading">

        <h1>Mes demandes</h1>

        <p>
          Consultez et gérez vos demandes d'échange.
        </p>

      </header>


      {/* ONGLETS ET FILTRE */}

      <div className="exchange-toolbar">

        <div className="exchange-tabs">

          <button
            type="button"
            aria-pressed={
              direction === "received"
            }
            className={
              `exchange-tab ${
                direction === "received"
                  ? "active"
                  : ""
              }`
            }
            disabled={Boolean(busy)}
            onClick={() =>
              updateParams("received", "")
            }
          >

            Reçues

            {counts && (

              <span className="exchange-count">
                {counts.pendingReceived}
              </span>

            )}

          </button>


          <button
            type="button"
            aria-pressed={
              direction === "sent"
            }
            className={
              `exchange-tab ${
                direction === "sent"
                  ? "active"
                  : ""
              }`
            }
            disabled={Boolean(busy)}
            onClick={() =>
              updateParams("sent", "")
            }
          >

            Envoyées

            {counts && (

              <span className="exchange-count">
                {counts.pendingSent}
              </span>

            )}

          </button>

        </div>


        <div className="exchange-filter">

          <label htmlFor="request-status">
            Statut
          </label>

          <select
            id="request-status"
            value={status}
            disabled={Boolean(busy)}
            onChange={event =>

              updateParams(
                direction,
                event.target.value
              )

            }
          >

            <option value="">
              Tous les statuts
            </option>

            {Object.entries(
              REQUEST_STATUSES
            ).map(([key, label]) => (

              <option
                key={key}
                value={key}
              >
                {label}
              </option>

            ))}

          </select>

        </div>

      </div>


      {/* MESSAGES */}

      {message && (

        <p
          className="exchange-feedback exchange-success"
          role="status"
        >
          {message}
        </p>

      )}


      {actionError && (

        <p
          className="exchange-feedback exchange-error"
          role="alert"
        >
          {actionError}
        </p>

      )}


      {/* CHARGEMENT */}

      {loading && (

        <div
          className="exchange-empty"
          role="status"
        >
          Chargement des demandes...
        </div>

      )}


      {/* ERREUR */}

      {!loading && error && (

        <div className="exchange-empty">

          <MemberIcon name="help" size={40} />

          <h3>Impossible de charger les demandes</h3>

          <p role="alert">{error}</p>

          <button
            type="button"
            className="exchange-btn exchange-btn-primary"
            onClick={() =>
              setRevision(value => value + 1)
            }
          >
            Réessayer
          </button>

        </div>

      )}


      {/* AUCUNE DEMANDE */}

      {!loading &&
       !error &&
       requests.length === 0 && (

        <div className="exchange-empty">

          <MemberIcon name="mail" size={44} />

          <h3>Aucune demande</h3>

          <p>

            {status

              ? "Aucune demande ne correspond à ce statut."

              : direction === "received"

                ? "Vous n'avez reçu aucune demande."

                : "Vous n'avez envoyé aucune demande."}

          </p>

          <Link
            to="/espace-membre/decouvrir"
            className="exchange-btn exchange-btn-primary"
          >
            Découvrir les profils
          </Link>

        </div>

      )}


      {/* LISTE DES DEMANDES */}

      {!loading &&
       !error &&
       requests.length > 0 && (

        <div className="exchange-list">

          {requests.map(request => (

            <RequestCard
              key={request.id}
              request={request}
              onAction={handleAction}
              busy={Boolean(busy)}
              from={currentPath}
            />

          ))}

        </div>

      )}


      {/* PAGINATION */}

      {!loading &&
       !error &&
       data &&
       (data.totalPages > 1 || page > 1) && (

        <nav
          className="exchange-pagination"
          aria-label="Pagination des demandes"
        >

          <button
            type="button"
            className="exchange-btn exchange-btn-secondary"
            disabled={page <= 1}
            onClick={() =>
              updateParams(
                direction,
                status,
                page - 1
              )
            }
          >
            Précédent
          </button>

          <span>
            Page {page}
          </span>

          <button
            type="button"
            className="exchange-btn exchange-btn-primary"
            disabled={page >= data.totalPages}
            onClick={() =>
              updateParams(
                direction,
                status,
                page + 1
              )
            }
          >
            Suivant
          </button>

        </nav>

      )}

    </section>

  );

}
