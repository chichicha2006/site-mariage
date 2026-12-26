import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";

import { api } from "../../api";
import MemberIcon from "../../components/member/MemberIcon";

import "./requests.css";
import "./exchanges.css";


// FORMAT DE L'HEURE

function formatTime(date) {

  return new Date(date).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit"
  });

}

// STATUT DU DERNIER MESSAGE

function getLastMessageStatus(conversation) {

  if (
    conversation.isClosed ||
    !conversation.lastMessageMine ||
    !conversation.lastMessageAt
  ) {
    return null;
  }

  // MESSAGE DEJA LU

  if (conversation.lastMessageReadAt) {
    return "Lu";
  }

  // CALCUL DU TEMPS ECOULE

  const elapsed = Math.max(
    0,

    Date.now() -
    new Date(conversation.lastMessageAt).getTime()
  );

  const minutes = Math.floor(
    elapsed / 60000
  );

  if (minutes === 0) {
    return "Envoyé à l'instant";
  }

  if (minutes < 60) {
    return `Envoyé il y a ${minutes}min`;
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return `Envoyé il y a ${hours}h`;
  }

  const days = Math.floor(hours / 24);

  if (days < 7) {
    return `Envoyé il y a ${days}j`;
  }

  const weeks = Math.floor(days / 7);

  return `Envoyé il y a ${weeks} semaine${weeks > 1 ? "s" : ""}`;

}


// COMPTEUR DES 15 JOURS

function getCountdown(conversation) {

  if (conversation.isClosed) {
    return "Cette discussion est terminée.";
  }

  if (!conversation.firstMessageAt) {
    return "Les 15 jours débuteront au premier message.";
  }

  const days = conversation.remainingDays;

  return `Fin automatique de la discussion dans ${days} jour${days > 1 ? "s" : ""}.`;

}


// CONVERSATION

function Conversation({ conversation }) {

  const [messages, setMessages] = useState([]);
  const [content, setContent] = useState("");
  const [timing, setTiming] = useState(null);

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const messagesRef = useRef(null);

  const currentTiming = timing || conversation;


  // RECUPERATION DES MESSAGES

  useEffect(() => {

    if (sending) return;

    let cancelled = false;
    let inFlight = false;

    async function loadMessages(silent = false) {

      if (inFlight) return;

      inFlight = true;

      try {

        const result = await api(
          `/exchange-requests/conversations/${conversation.id}/messages`
        );

        if (!cancelled) {

          setMessages(result.messages);
          setTiming(result);
          setError("");


          // MARQUER LES MESSAGES RECUS COMME LUS

          if (
            document.visibilityState === "visible" &&
            document.hasFocus()
          ) {

            const unreadIds = result.messages
              .filter(message =>
                !message.mine && !message.readAt
              )
              .map(message => message.id);

            for (
              let index = 0;
              index < unreadIds.length && !cancelled;
              index += 200
            ) {

              if (
                document.visibilityState !== "visible" ||
                !document.hasFocus()
              ) {
                break;
              }

              const messageIds = unreadIds.slice(
                index,
                index + 200
              );

              try {

                await api(
                  `/exchange-requests/conversations/${conversation.id}/read`,

                  {
                    method: "PATCH",
                    body: { messageIds }
                  }
                );

              } catch {

                // Nouvelle tentative à la prochaine actualisation

                break;

              }

            }

          }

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

    loadMessages();

    const refresh = () => loadMessages(true);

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

  }, [conversation.id, sending]);


  // DEFILER VERS LE DERNIER MESSAGE

  useEffect(() => {

    if (messagesRef.current) {
      messagesRef.current.scrollTop =
        messagesRef.current.scrollHeight;
    }

  }, [messages.length]);


  // ENVOYER UN MESSAGE

  async function sendMessage(event) {

    event.preventDefault();

    if (
      !content.trim() ||
      sending ||
      currentTiming.isClosed
    ) {
      return;
    }

    setSending(true);
    setError("");

    try {

      const result = await api(
        `/exchange-requests/conversations/${conversation.id}/messages`,

        {
          method: "POST",
          body: {
            content: content.trim()
          }
        }
      );

      setMessages(previous =>
        previous.some(item =>
          item.id === result.message.id
        )

          ? previous

          : [...previous, result.message]
      );

      setTiming(result);
      setContent("");

    } catch (err) {

      setError(err.message);

    } finally {

      setSending(false);

    }

  }


  return (

    <article className="exchange-card chat-conversation">

      {/* IDENTITE DU MEMBRE */}

      <header className="chat-header">

        <div className="exchange-avatar">

          {conversation.member.pseudo
            .charAt(0)
            .toUpperCase()}

        </div>

        <div className="exchange-card-identity">

          <h3>{conversation.member.pseudo}</h3>

          <p>Conversation privée</p>

        </div>

      </header>


      {/* COMPTEUR DES 15 JOURS */}

      <p className="chat-countdown">
        {getCountdown(currentTiming)}
      </p>


      {/* MESSAGES */}

      <div
        className="chat-messages"
        ref={messagesRef}
      >

        {loading && (

          <p className="chat-empty">
            Chargement des messages...
          </p>

        )}


        {!loading && messages.length === 0 && (

          <div className="chat-empty">

            <MemberIcon name="messages" size={36} />

            <h3>Aucun message</h3>

          </div>

        )}


        {messages.map(message => (

          <div
            key={message.id}
            className={`chat-message-row ${
              message.mine ? "mine" : "received"
            }`}
          >

            {/* CONTENU DU MESSAGE */}

            <div className="chat-bubble">
              {message.content}
            </div>


            {/* HEURE ET STATUT DE LECTURE */}

            <span className="chat-message-time">

              {formatTime(message.sentAt)}

              {message.mine && (

                <span
                  className={`chat-read-status ${
                    message.readAt ? "read" : ""
                  }`}
                >

                  {" · "}

                  {message.readAt ? "Lu" : "Envoyé"}

                  {message.readAt && (

                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >

                      <path d="m3 12 4 4L17 6" />

                      <path d="m11 16 10-10" />

                    </svg>

                  )}

                </span>

              )}

            </span>

          </div>

        ))}

      </div>


      {/* ERREUR */}

      {error && (

        <p
          className="exchange-feedback exchange-error"
          role="alert"
        >
          {error}
        </p>

      )}


      {/* CHAMP DE SAISIE */}

      {!currentTiming.isClosed ? (

        <form
          className="chat-composer"
          onSubmit={sendMessage}
        >

          <input
            type="text"
            value={content}
            placeholder="Écrire un message..."
            aria-label="Votre message"
            maxLength={2000}
            disabled={sending || loading}
            onChange={event =>
              setContent(event.target.value)
            }
          />

          <button
            type="submit"
            className="chat-send"
            aria-label="Envoyer le message"
            disabled={
              sending ||
              loading ||
              !content.trim()
            }
          >

            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >

              <path d="M22 2 7 11 2 12 12 22 22 2Z" />

              <path d="M22 2 12 12" />

            </svg>

          </button>

        </form>

      ) : (

        <p className="chat-closed">

          Vous ne pouvez plus envoyer de messages.

        </p>

      )}

    </article>

  );

}


// PAGE MES ECHANGES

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


          // CONSERVER LA CONVERSATION OUVERTE

          setSelectedId(previous =>

            result.conversations.some(
              item => item.id === previous
            )

              ? previous

              : result.conversations[0]?.id || null

          );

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

        <div className="chat-layout">


          {/* LISTE DES CONVERSATIONS */}

          <aside className="exchange-card chat-sidebar">

            {conversations.map(conversation => (

              <button
                key={conversation.id}
                type="button"

                aria-pressed={
                  selectedConversation.id === conversation.id
                }

                className={`chat-contact ${
                  selectedConversation.id === conversation.id

                    ? "active"

                    : ""
                }`}

                onClick={() =>
                  setSelectedId(conversation.id)
                }
              >

                {/* AVATAR */}

                <span className="exchange-avatar">

                  {conversation.member.pseudo
                    .charAt(0)
                    .toUpperCase()}

                </span>


                {/* PSEUDO ET DERNIER MESSAGE */}

                <div className="chat-contact-info">                                    
                  <strong>
                    {conversation.member.pseudo}
                  </strong>

                  <div className="chat-preview-row">
                    <small
                      className={`chat-last-message ${
                        conversation.unreadCount > 0
                          ? "chat-unread-preview"
                          : ""
                      }`}
                    >

                      {conversation.isClosed
                        ? "Discussion terminée"
                        : conversation.lastMessage ||
                          "Aucun message"}

                    </small>


                    {/* STATUT DU DERNIER MESSAGE ENVOYE */}
                    {getLastMessageStatus(conversation) && (
                      <span className="chat-preview-status">
                        {getLastMessageStatus(conversation)}
                        {conversation.lastMessageReadAt && (

                          <svg
                            width="12"
                            height="12"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="m3 12 4 4L17 6" />
                            <path d="m11 16 10-10" />

                          </svg>

                        )}
                      </span>
                    )}
                  </div>

                </div>


                {/* COMPTEUR DES MESSAGES NON LUS */}

                {conversation.unreadCount > 0 && (

                  <span
                    className="chat-unread-count"

                    aria-label={
                      `${conversation.unreadCount} messages non lus`
                    }
                  >

                    {conversation.unreadCount > 99

                      ? "99+"

                      : conversation.unreadCount}

                  </span>

                )}

              </button>

            ))}

          </aside>


          {/* DISCUSSION OUVERTE */}

          <Conversation
            key={selectedConversation.id}
            conversation={selectedConversation}
          />

        </div>

      )}

    </section>

  );

}