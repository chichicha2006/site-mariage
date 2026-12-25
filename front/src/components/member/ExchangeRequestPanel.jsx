
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { api } from "../../api";

import MemberIcon from "./MemberIcon";

import "../../pages/member/requests.css";


// STATUTS DES DEMANDES

export const REQUEST_STATUSES = {
  pending: "En attente",
  accepted: "Acceptée",
  rejected: "Refusée",
  cancelled: "Annulée"
};


// FORMATAGE DES DATES

export function formatRequestDate(value) {

  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short"
  });

}


// BADGE DE STATUT

export function RequestStatus({ status }) {

  return (

    <span className={`exchange-status ${status}`}>

      {REQUEST_STATUSES[status] || status}

    </span>

  );

}


// BOUTONS D'ACTION

export function RequestActions({
  request,
  onAction,
  busy
}) {

  if (!request) return null;


  const handleAction = action => {

    if (
      action === "reject" &&
      !window.confirm(
        "Voulez-vous vraiment refuser cette demande ?"
      )
    ) {
      return;
    }

    if (
      action === "cancel" &&
      !window.confirm(
        "Voulez-vous vraiment annuler cette demande ?"
      )
    ) {
      return;
    }

    onAction(action);

  };


  return (

    <>

      {request.canAccept && (

        <button
          type="button"
          className="exchange-btn exchange-btn-primary"
          disabled={busy}
          onClick={() =>
            handleAction("accept")
          }
        >
          Accepter
        </button>

      )}


      {request.canReject && (

        <button
          type="button"
          className="exchange-btn exchange-btn-danger"
          disabled={busy}
          onClick={() =>
            handleAction("reject")
          }
        >
          Refuser
        </button>

      )}


      {request.canCancel && (

        <button
          type="button"
          className="exchange-btn exchange-btn-secondary"
          disabled={busy}
          onClick={() =>
            handleAction("cancel")
          }
        >
          Annuler la demande
        </button>

      )}

    </>

  );

}


// PANNEAU DU PROFIL DETAILLE

export default function ExchangeRequestPanel({
  memberId
}) {

  const [data, setData] = useState(null);

  const [loading, setLoading] = useState(true);

  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");

  const [actionError, setActionError] =
    useState("");

  const [message, setMessage] = useState("");

  const [revision, setRevision] = useState(0);


  // RECUPERATION DE LA DEMANDE EXISTANTE

  useEffect(() => {

    let cancelled = false;

    async function loadRequest() {

      setLoading(true);
      setError("");

      try {

        const result = await api(
          `/exchange-requests/with/${memberId}`
        );

        if (!cancelled) {
          setData(result);
        }

      } catch (err) {

        if (!cancelled) {
          setData(null);
          setError(err.message);
        }

      } finally {

        if (!cancelled) {
          setLoading(false);
        }

      }

    }

    loadRequest();

    return () => {
      cancelled = true;
    };

  }, [memberId, revision]);


  const request = data?.request;


  // ACTUALISATION A LA FIN DU DELAI DE 7 JOURS

  useEffect(() => {

    if (
      request?.status !== "rejected" ||
      data?.canSend ||
      !request.retryAt
    ) {
      return;
    }

    const remaining =
      new Date(request.retryAt).getTime() -
      Date.now();

    if (remaining <= 0) return;

    const timer = setTimeout(() => {

      setRevision(value => value + 1);

    }, remaining + 1000);

    return () => clearTimeout(timer);

  }, [
    request?.status,
    request?.retryAt,
    data?.canSend
  ]);


  // ENVOYER UNE DEMANDE

  async function sendRequest() {

    if (busy) return;

    setBusy(true);
    setActionError("");
    setMessage("");

    try {

      const result = await api(
        "/exchange-requests",
        {
          method: "POST",
          body: { memberId }
        }
      );

      setData({
        request: result.request,
        canSend: result.request.canSend
      });

      setMessage(result.message);

    } catch (err) {

      setActionError(err.message);

      setRevision(value => value + 1);

    } finally {

      setBusy(false);

    }

  }


  // ACCEPTER, REFUSER OU ANNULER

  async function updateRequest(action) {

    if (!request || busy) return;

    setBusy(true);
    setActionError("");
    setMessage("");

    try {

      const result = await api(
        `/exchange-requests/${request.id}`,

        {
          method: "PATCH",
          body: { action }
        }
      );

      setData({
        request: result.request,
        canSend: result.request.canSend
      });

      setMessage(result.message);

    } catch (err) {

      setActionError(err.message);

      setRevision(value => value + 1);

    } finally {

      setBusy(false);

    }

  }


  // MESSAGE SELON LE STATUT

  function getDescription() {

    if (!data) return "";

    if (!request) {
      return "Ce profil vous intéresse ?";
    }

    if (request.status === "pending") {

      return request.direction === "sent"

        ? "Votre demande est en attente de réponse."

        : "Ce membre vous a envoyé une demande.";

    }

    if (request.status === "accepted") {
      return "Votre demande d'échange a été acceptée.";
    }

    if (request.status === "cancelled") {
      return "La demande précédente a été annulée.";
    }

    if (request.status === "rejected") {

      if (data.canSend) {
        return "Vous pouvez envoyer une nouvelle demande.";
      }

      return (
        "Nouvelle demande possible à partir du " +
        formatRequestDate(request.retryAt)
      );

    }

    return "";

  }


  return (

    <section className="exchange-panel">

      <div className="exchange-panel-main">

        <div className="exchange-panel-info">

          <div className="exchange-panel-heading">

            <MemberIcon name="mail" size={22} />

            <h2>Demande d'échange</h2>

            {request && !loading && (

              <RequestStatus
                status={request.status}
              />

            )}

          </div>

          {loading && (
            <p role="status">Chargement...</p>
          )}

          {!loading && !error && (
            <p>{getDescription()}</p>
          )}

        </div>


        {!loading && !error && (

          <div className="exchange-actions">

            {data?.canSend && (

              <button
                type="button"
                className="exchange-btn exchange-btn-primary"
                onClick={sendRequest}
                disabled={busy}
              >

                <MemberIcon
                  name="mail"
                  size={18}
                />

                {busy

                  ? "Envoi..."

                  : request

                    ? "Envoyer une nouvelle demande"

                    : "Demander un échange"}

              </button>

            )}


            <RequestActions
              request={request}
              onAction={updateRequest}
              busy={busy}
            />


            {request?.status === "accepted" && (

              <Link
                to="/espace-membre/demandes"
                className="exchange-btn exchange-btn-secondary"
              >
                Mes demandes
              </Link>

            )}

          </div>

        )}

      </div>


      {error && (

        <div className="exchange-feedback exchange-error">

          <p role="alert">{error}</p>

          <button
            type="button"
            className="exchange-btn exchange-btn-secondary"
            onClick={() =>
              setRevision(value => value + 1)
            }
          >
            Réessayer
          </button>

        </div>

      )}


      {actionError && (

        <p
          className="exchange-feedback exchange-error"
          role="alert"
        >
          {actionError}
        </p>

      )}


      {message && (

        <p
          className="exchange-feedback exchange-success"
          role="status"
        >
          {message}
        </p>

      )}

    </section>

  );

}
