import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { api } from "../../api";
import MemberIcon from "../../components/member/MemberIcon";

import "./requests.css";

export default function Exchanges() {

  const [conversations, setConversations] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // CHARGEMENT DES CONVERSATIONS

  useEffect(() => {

    let cancelled = false;
    let inFlight = false;

    async function loadConversations(silent = false) {

      if (inFlight) return;

      inFlight = true;

      try {

        const result = await api(
          "/exchange-requests/conversations"
        );

        if (!cancelled) {
          setConversations(result.conversations);
          setError("");
        }

      } catch (err) {

        if (!cancelled && !silent) {
          setError(err.message);
        }

      } finally {

        inFlight = false;

        if (!cancelled) {
          setLoading(false);
        }

      }
    }

    loadConversations();

    const refresh = () => loadConversations(true);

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

  }, []);


  // CONVERSATION SELECTIONNEE

  const selectedConversation =
    conversations.find(item => item.id === selectedId)
    || conversations[0]
    || null;


  // COMPTEUR DES 15 JOURS

  function getCountdown(conversation) {

    if (conversation.isClosed) {
      return "Cette discussion est terminée.";
    }

    if (!conversation.firstMessageAt) {
      return "Les 15 jours débuteront au premier message.";
    }

    if (conversation.remainingDays === 1) {
      return "Fin automatique de la discussion dans 1 jour.";
    }

    return `Fin automatique de la discussion dans ${conversation.remainingDays} jours.`;
  }


  return (

    <section className="exchange-page">

      <header className="exchange-page-heading">

        <h1>Mes échanges</h1>

        <p>Retrouvez vos conversations privées.</p>

      </header>


      {/* CHARGEMENT */}

      {loading && (
        <div className="exchange-empty">
          Chargement des échanges...
        </div>
      )}


      {/* ERREUR */}

      {!loading && error && (
        <div className="exchange-empty" role="alert">
          {error}
        </div>
      )}


      {/* AUCUN ECHANGE */}

      {!loading && !error &&
        conversations.length === 0 && (

        <div className="exchange-empty">

          <MemberIcon name="messages" size={44} />

          <h3>Aucun échange</h3>

          <p>
            Vos conversations apparaîtront ici
            après l'acceptation d'une demande.
          </p>

          <Link
            to="/espace-membre/demandes"
            className="exchange-btn exchange-btn-primary"
          >
            Voir mes demandes
          </Link>

        </div>
      )}


      {/* MESSAGERIE */}

      {!loading && !error &&
        selectedConversation && (

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "18px",
            alignItems: "stretch"
          }}
        >

          {/* LISTE DES CONVERSATIONS */}

          <aside
            className="exchange-card"
            style={{
              flex: "1 1 260px"
            }}
          >

            {conversations.map(conversation => (

              <button
                key={conversation.id}
                type="button"
                aria-pressed={
                  selectedConversation.id === conversation.id
                }
                className={`exchange-btn ${
                  selectedConversation.id === conversation.id
                    ? "exchange-btn-primary"
                    : "exchange-btn-secondary"
                }`}
                onClick={() =>
                  setSelectedId(conversation.id)
                }
              >

                <span className="exchange-avatar">

                  {conversation.member.pseudo
                    .charAt(0)
                    .toUpperCase()}

                </span>

                <span>
                  {conversation.member.pseudo}
                </span>

              </button>

            ))}

          </aside>


          {/* DISCUSSION */}

          <article
            className="exchange-card"
            style={{
              flex: "3 1 420px",
              minHeight: "420px"
            }}
          >

            {/* IDENTITE DU MEMBRE */}

            <header
              className="exchange-card-header"
              style={{
                borderBottom: "1px solid var(--e-stone)",
                paddingBottom: "15px"
              }}
            >

              <div className="exchange-avatar">

                {selectedConversation.member.pseudo
                  .charAt(0)
                  .toUpperCase()}

              </div>

              <div className="exchange-card-identity">

                <h3>
                  {selectedConversation.member.pseudo}
                </h3>

                <p>Conversation privée</p>

              </div>

            </header>


            {/* COMPTEUR DES 15 JOURS */}

            <p
              style={{
                textAlign: "center",
                fontSize: "11px",
                fontWeight: "400",
                color: "var(--e-muted)",
                margin: "4px 0"
              }}
            >
              {getCountdown(selectedConversation)}
            </p>


            {/* CONTENU DE LA CONVERSATION */}

            <div
              className="exchange-empty"
              style={{
                flex: 1,
                border: "none"
              }}
            >

              <MemberIcon name="messages" size={36} />

              <h3>Aucun message</h3>

            </div>

          </article>

        </div>
      )}

    </section>
  );
}