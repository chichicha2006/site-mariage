import {
  useEffect,
  useRef,
  useState
} from "react";

import {
  Link,
  NavLink
} from "react-router-dom";

import MemberIcon from "./MemberIcon";
import { memberInitials } from "./memberNavigation";

export default function MemberNavbar({
  user,
  expanded,
  onToggle,
  onLogout
}) {
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const closeOutside = e => {
      if (!menuRef.current?.contains(e.target)) {
        setMenu(false);
      }
    };

    const closeEscape = e => {
      if (e.key === "Escape") {
        setMenu(false);
      }
    };

    document.addEventListener(
      "pointerdown",
      closeOutside
    );

    document.addEventListener(
      "keydown",
      closeEscape
    );

    return () => {
      document.removeEventListener(
        "pointerdown",
        closeOutside
      );

      document.removeEventListener(
        "keydown",
        closeEscape
      );
    };
  }, []);

  return (
    <header className="member-topbar">

      {/* RÉDUIRE / OUVRIR LE MENU */}
      <button
        className="member-icon-button"
        type="button"
        onClick={onToggle}
        aria-controls="member-sidebar"
        aria-expanded={expanded}
        title="Ouvrir ou réduire le menu"
        aria-label="Ouvrir ou réduire le menu"
      >
        <MemberIcon name="panel" size={22} />
      </button>

      <div className="member-topbar-right">

        {/* NOTIFICATIONS */}
        <NavLink
          to="/espace-membre/notifications"
          className="member-icon-button"
          aria-label="Notifications"
          title="Notifications"
          onClick={() => setMenu(false)}
        >
          <MemberIcon name="bell" size={22} />
        </NavLink>

        {/* MENU DU COMPTE */}
        <div
          className="member-account-menu"
          ref={menuRef}
        >
          <button
            type="button"
            className="member-account-trigger"
            onClick={() => setMenu(v => !v)}
            aria-expanded={menu}
            aria-controls="member-account-dropdown"
          >
            <span className="member-avatar">
              {memberInitials(user)}
            </span>

            <span className="member-topbar-pseudo">
              {user.pseudo}
            </span>

            <MemberIcon name="down" size={16} />
          </button>

          {menu && (
            <div
              className="member-dropdown"
              id="member-account-dropdown"
            >
              <Link
                to="/espace-membre/profil"
                onClick={() => setMenu(false)}
              >
                <MemberIcon name="user" />
                Mon profil
              </Link>

              <Link
                to="/espace-membre/parametres"
                onClick={() => setMenu(false)}
              >
                <MemberIcon name="settings" />
                Paramètres
              </Link>

              <button
                type="button"
                onClick={onLogout}
              >
                <MemberIcon name="logout" />
                Déconnexion
              </button>
            </div>
          )}

        </div>
      </div>
    </header>
  );
}