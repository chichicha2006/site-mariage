import { Link, NavLink } from "react-router-dom";
import MemberIcon from "./MemberIcon";
import { useEffect, useState } from "react";
import { api } from "../../api";

import {
  memberGroups,
  memberInitials
} from "./memberNavigation";


export default function MemberSidebar({
  user,
  collapsed,
  onNavigate,
  onLogout
}) {

  // NOTIFICATIONS

  const [pendingReceived, setPendingReceived] =
    useState(0);

  const [unreadMessages, setUnreadMessages] =
    useState(0);

  const userId = user?.id || user?._id;


  // ACTUALISATION DES NOTIFICATIONS

  useEffect(() => {

    let cancelled = false;
    let inFlight = false;

    setPendingReceived(0);
    setUnreadMessages(0);

    async function loadNotifications() {

      if (inFlight) return;

      inFlight = true;

      try {

        const result = await api(
          "/exchange-requests/pending-count"
        );

        if (!cancelled) {

          setPendingReceived(
            result.pendingReceived || 0
          );

          setUnreadMessages(
            result.unreadMessages || 0
          );

        }

      } catch {
        // Nouvelle tentative à la prochaine actualisation
      } finally {

        inFlight = false;

      }

    }

    loadNotifications();

    const interval = window.setInterval(() => {

      if (document.visibilityState === "visible") {
        loadNotifications();
      }

    }, 5000);

    window.addEventListener(
      "focus",
      loadNotifications
    );

    return () => {

      cancelled = true;

      window.clearInterval(interval);

      window.removeEventListener(
        "focus",
        loadNotifications
      );

    };

  }, [userId]);


  return (

    <aside
      id="member-sidebar"
      className="member-sidebar"
      aria-label="Menu membre"
    >

      {/* LOGO */}

      <Link
        to="/espace-membre"
        className="member-brand"
        onClick={onNavigate}
        aria-label="MonSite, accueil membre"
      >

        <span className="member-brand-icon">
          <MemberIcon name="heart" size={22} />
        </span>

        <span className="member-hide">
          MonSite
        </span>

      </Link>


      {/* NAVIGATION */}

      <nav
        className="member-nav"
        aria-label="Navigation principale"
      >

        {memberGroups.map(group => (

          <section
            className="member-nav-group"
            key={group.title}
          >

            <p className="member-group-title member-hide">
              {group.title}
            </p>

            {group.items.map(item => (

              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/espace-membre"}
                onClick={onNavigate}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                className={({ isActive }) =>
                  "member-nav-link" +
                  (isActive ? " is-active" : "")
                }
              >

                <MemberIcon name={item.icon} />

                <span className="member-hide">
                  {item.label}
                </span>


                {/* POINT ROUGE : MES DEMANDES */}

                {item.path === "/espace-membre/demandes" &&
                  pendingReceived > 0 && (

                  <span
                    className="member-request-dot"
                    role="img"
                    aria-label={`${pendingReceived} demandes reçues en attente`}
                    title={`${pendingReceived} demandes reçues en attente`}
                  />

                )}


                {/* POINT ROUGE : MES ECHANGES */}

                {item.path === "/espace-membre/echanges" &&
                  unreadMessages > 0 && (

                  <span
                    className="member-request-dot"
                    role="img"
                    aria-label={`${unreadMessages} messages non lus`}
                    title={`${unreadMessages} messages non lus`}
                  />

                )}

              </NavLink>

            ))}

          </section>

        ))}

      </nav>


      {/* MEMBRE CONNECTE */}

      <div className="member-sidebar-footer">

        <Link
          className="member-sidebar-account"
          to="/espace-membre/profil"
          onClick={onNavigate}
          aria-label="Mon profil"
        >

          <span className="member-avatar">
            {memberInitials(user)}
          </span>

          <span className="member-account-text member-hide">
            <strong>{user.pseudo}</strong>
            <small>Compte validé</small>
          </span>

        </Link>


        <button
          className="member-icon-button member-logout"
          type="button"
          onClick={onLogout}
          aria-label="Déconnexion"
          title="Déconnexion"
        >

          <MemberIcon name="logout" />

        </button>

      </div>

    </aside>

  );

}