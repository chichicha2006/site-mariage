import { Link, NavLink } from "react-router-dom";
import MemberIcon from "./MemberIcon";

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
              </NavLink>
            ))}
          </section>
        ))}
      </nav>

      {/* MEMBRE CONNECTÉ */}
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