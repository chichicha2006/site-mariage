import { useEffect, useState } from "react";

import {
  Link,
  Outlet,
  useLocation,
  useNavigate
} from "react-router-dom";

import { useAuth } from "../../AuthContext";

import MemberSidebar from "./MemberSidebar";
import MemberNavbar from "./MemberNavbar";
import MemberIcon from "./MemberIcon";

import { memberPages } from "./memberNavigation";

import "./member.css";

export default function MemberLayout() {
  const { user, logout, refresh } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);

  const [mobile, setMobile] = useState(() =>
    window.matchMedia("(max-width: 760px)").matches
  );

  const [mobileOpen, setMobileOpen] = useState(false);

  // Détection de la taille de l'écran
  useEffect(() => {
    const media = window.matchMedia(
      "(max-width: 760px)"
    );

    const change = e => {
      setMobile(e.matches);
      setMobileOpen(false);
    };

    media.addEventListener("change", change);

    return () => {
      media.removeEventListener("change", change);
    };
  }, []);

  // Fermer le menu mobile lors d'un changement de page
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Vérifier de nouveau la session au retour sur la fenêtre
  useEffect(() => {
    const onFocus = () => {
      refresh();
    };

    window.addEventListener("focus", onFocus);

    return () => {
      window.removeEventListener("focus", onFocus);
    };
  }, [refresh]);

  // Fermer le menu mobile avec Échap
  useEffect(() => {
    if (!mobileOpen) return;

    const onKey = e => {
      if (e.key === "Escape") {
        setMobileOpen(false);
      }
    };

    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const handleLogout = () => {
    logout();
    navigate("/", { replace: true });
  };

  const title =
    memberPages.find(
      item => item.path === location.pathname
    )?.label || "Tableau de bord";

  const expanded = mobile
    ? mobileOpen
    : !collapsed;

  return (
    <div
      className={`member-layout${
        !mobile && collapsed
          ? " is-collapsed"
          : ""
      }${
        mobileOpen
          ? " is-mobile-open"
          : ""
      }`}
    >
      {/* FOND DU MENU MOBILE */}
      {mobileOpen && (
        <button
          className="member-overlay"
          onClick={() => setMobileOpen(false)}
          aria-label="Fermer le menu"
        />
      )}

      {/* BARRE LATÉRALE */}
      <MemberSidebar
        user={user}
        collapsed={!mobile && collapsed}
        onNavigate={() => setMobileOpen(false)}
        onLogout={handleLogout}
      />

      <div className="member-main">

        {/* BARRE SUPÉRIEURE */}
        <MemberNavbar
          user={user}
          expanded={expanded}
          onToggle={() =>
            mobile
              ? setMobileOpen(v => !v)
              : setCollapsed(v => !v)
          }
          onLogout={handleLogout}
        />

        {/* FIL D'ARIANE */}
        <nav
          className="member-breadcrumb"
          aria-label="Fil d’Ariane"
        >
          <Link to="/espace-membre">
            <MemberIcon name="home" size={16} />
            Accueil
          </Link>

          <MemberIcon name="right" size={14} />

          <span aria-current="page">
            {title}
          </span>
        </nav>

        {/* CONTENU DE LA PAGE */}
        <main className="member-content">
          <Outlet />
        </main>

      </div>
    </div>
  );
}