import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { api } from "../../api";
import MemberIcon from "./MemberIcon";

import "../../pages/member/requests.css";


// STATUTS DES DEMANDES

export const REQUEST_STATUSES = {
  pending: "En attente",
  accepted: "Acceptée",
  rejected: "Refusée"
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
  const [showRejectPopup, setShowRejectPopup] =
    useState(false);

  if (!request) return null;

  return (
    <>
      {request.canAccept && (
        <button
          type="button"
          className="exchange-btn exchange-btn-primary"
          disabled={busy}
          onClick={() => onAction("accept")}
        >
          Accepter
        </button>
      )}

      {request.canReject && (
        <button
          type="button"
          className="exchange-btn exchange-btn-danger"
          disabled={busy}
          onClick={() => setShowRejectPopup(true)}
        >
          Refuser
        </button>
      )}

      {request.canCancel && (
        <button
          type="button"
          className="exchange-btn exchange-btn-secondary"
          disabled={busy}
          onClick={() => onAction("cancel")}
        >
          Annuler la demande
        </button>
      )}

      {showRejectPopup && (
        <ConfirmationPopup
          title="Refuser la demande ?"
          message="Voulez-vous vraiment refuser cette demande ?"
          confirmLabel="Refuser"
          onClose={() => setShowRejectPopup(false)}
          onConfirm={() => {
            setShowRejectPopup(false);
            onAction("reject");
          }}
        />
      )}
    </>
  );
}


// POPUP REUTILISABLE

function ConfirmationPopup({
  title,
  message,
  confirmLabel = "OK",
  onClose,
  onConfirm
}) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    const previousOverflow =
      document.body.style.overflow;

    dialog.showModal();

    document.body.style.overflow = "hidden";

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="exchange-cancellation-popup"
      aria-label={title}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <button
        type="button"
        className="exchange-popup-close"
        aria-label="Fermer"
        onClick={onClose}
      >
        ×
      </button>

      <h2>{title}</h2>

      {message && (
        <p className="exchange-popup-message">
          {message}
        </p>
      )}

      <div className="exchange-popup-actions">

        {onConfirm && (
          <button
            type="button"
            className="exchange-btn exchange-btn-secondary"
            onClick={onClose}
            autoFocus
          >
            Annuler
          </button>
        )}

        <button
          type="button"
          className="exchange-btn exchange-btn-primary exchange-popup-ok"
          onClick={onConfirm || onClose}
          autoFocus={!onConfirm}
        >
          {confirmLabel}
        </button>

      </div>
    </dialog>
  );
}


// POPUP DEMANDE ANNULEE

export function CancellationPopup({ onClose }) {
  return (
    <ConfirmationPopup
      title="Demande annulée"
      onClose={onClose}
    />
  );
}


// PANNEAU DU PROFIL DETAILLE

export default function ExchangeRequestPanel({ memberId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");

  const [showCancellation, setShowCancellation] =
    useState(false);

  const [revision, setRevision] = useState(0);


  // RECUPERATION DE LA DEMANDE EXISTANTE

  useEffect(() => {
    if (busy) return;

    let cancelled = false;
    let inFlight = false;

    async function loadRequest(silent = false) {
      if (inFlight) return;

      inFlight = true;

      if (!silent) {
        setLoading(true);
        setError("");
      }

      try {
        const result = await api(
          `/exchange-requests/with/${memberId}`
        );

        if (!cancelled) {
          setData(result);
          setError("");
        }

      } catch (err) {
        if (!cancelled && !silent) {
          setData(null);
          setError(err.message);
        }

      } finally {
        inFlight = false;

        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadRequest();

    const refresh = () => loadRequest(true);

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    }, 5000);

    window.addEventListener("focus", refresh);

    return () => {
      cancelled = true;

      window.clearInterval(interval);

      window.removeEventListener("focus", refresh);
    };

  }, [memberId, revision, busy]);

  const request = data?.request;


  // FIN DU DELAI DE 7 JOURS

  useEffect(() => {
    if (
      request?.status !== "rejected" ||
      data?.canSend ||
      !request.retryAt
    ) {
      return;
    }

    const remaining =
      new Date(request.retryAt).getTime() - Date.now();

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
      const result = await api("/exchange-requests", {
        method: "POST",
        body: { memberId }
      });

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

      if (action === "cancel") {
        setData({
          request: null,
          canSend: result.canSend
        });

        setShowCancellation(true);

      } else {
        setData({
          request: result.request,
          canSend: result.request.canSend
        });

        setMessage(result.message);
      }

    } catch (err) {
      setActionError(err.message);
      setRevision(value => value + 1);

    } finally {
      setBusy(false);
    }
  }


  // DESCRIPTION SELON LE STATUT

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
              <RequestStatus status={request.status} />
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
                <MemberIcon name="mail" size={18} />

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

      {showCancellation && (
        <CancellationPopup
          onClose={() => setShowCancellation(false)}
        />
      )}

    </section>
  );
}