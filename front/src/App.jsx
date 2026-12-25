
import {
  Routes,
  Route,
  Navigate,
  Outlet
} from "react-router-dom";

import Navbar from "./components/Navbar";

import ProtectedRoute
  from "./components/ProtectedRoute";

import MemberLayout
  from "./components/member/MemberLayout";

import {
  memberPages
} from "./components/member/memberNavigation";

import Home from "./pages/Home";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Pending from "./pages/Pending";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";

import Discover from "./pages/member/Discover";

import MemberProfile
  from "./pages/member/MemberProfile";

import Requests from "./pages/member/Requests";
import Exchanges from "./pages/member/Exchanges";


// STRUCTURE DU SITE PUBLIC

function PublicLayout() {

  return (

    <>

      <Navbar />

      <main className="container">
        <Outlet />
      </main>

    </>

  );

}


// PAGES MEMBRES TEMPORAIREMENT VIDES

function EmptyMemberPage() {
  return null;
}


// ROUTES DE L'APPLICATION

export default function App() {

  return (

    <Routes>

      {/* SITE PUBLIC ET ADMINISTRATION */}

      <Route element={<PublicLayout />}>

        <Route
          path="/"
          element={<Home />}
        />

        <Route
          path="/inscription"
          element={<Register />}
        />

        <Route
          path="/connexion"
          element={<Login />}
        />

        <Route
          path="/attente"
          element={<Pending />}
        />

        <Route
          path="/admin"
          element={

            <ProtectedRoute adminOnly>
              <Admin />
            </ProtectedRoute>

          }
        />

      </Route>


      {/* ANCIENNE ROUTE PROFIL */}

      <Route
        path="/profil"
        element={

          <Navigate
            to="/espace-membre/profil"
            replace
          />

        }
      />


      {/* ESPACE MEMBRE PROTEGE */}

      <Route
        path="/espace-membre"
        element={

          <ProtectedRoute approvedOnly>
            <MemberLayout />
          </ProtectedRoute>

        }
      >

        {/* TABLEAU DE BORD */}

        <Route
          index
          element={<EmptyMemberPage />}
        />


        {/* MON PROFIL */}

        <Route
          path="profil"
          element={<Profile />}
        />


        {/* DECOUVRIR */}

        <Route
          path="decouvrir"
          element={<Discover />}
        />


        {/* PROFIL DETAILLE */}

        <Route
          path="decouvrir/:id"
          element={<MemberProfile />}
        />


        {/* MES DEMANDES */}

        <Route
          path="demandes"
          element={<Requests />}
        />

        {/* MES ECHANGES */}

        <Route
          path="echanges"
          element={<Exchanges />}
        />

        {/* AUTRES RUBRIQUES */}

        {memberPages

          .filter(page =>

            ![
              "/espace-membre",
              "/espace-membre/profil",
              "/espace-membre/decouvrir",
              "/espace-membre/demandes",
              "/espace-membre/echanges"

            ].includes(page.path)

          )

          .map(page => (

            <Route
              key={page.path}
              path={page.path.replace(
                "/espace-membre/",
                ""
              )}
              element={<EmptyMemberPage />}
            />

          ))}


        {/* PAGE MEMBRE INCONNUE */}

        <Route
          path="*"
          element={

            <Navigate
              to="/espace-membre"
              replace
            />

          }
        />

      </Route>


      {/* PAGE INCONNUE */}

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>

  );

}
