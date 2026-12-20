import { useState } from "react";

import {
  Link,
  useNavigate
} from "react-router-dom";

import { useAuth } from "../AuthContext";

import PasswordInput from "../components/PasswordInput";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async e => {
    e.preventDefault();

    setError("");
    setSubmitting(true);

    try {
      const user = await login(
        identifier,
        password
      );

      if (user.role === "admin") {
        navigate("/admin");
      } else {
        navigate("/espace-membre", {
          replace: true
        });
      }

    } catch (err) {
      setError(err.message);

    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card form-card">

      <h2>Connexion</h2>

      <form onSubmit={onSubmit}>

        <label>
          Email ou pseudo

          <input
            value={identifier}
            onChange={e =>
              setIdentifier(e.target.value)
            }
            autoComplete="username"
            required
          />
        </label>

        <label>
          Mot de passe

          <PasswordInput
            value={password}
            onChange={e =>
              setPassword(e.target.value)
            }
            autoComplete="current-password"
            required
          />
        </label>

        {error && (
          <p className="alert alert-error">
            {error}
          </p>
        )}

        <button
          className="btn btn-primary btn-block"
          disabled={submitting}
        >
          {submitting
            ? "Connexion…"
            : "Se connecter"
          }
        </button>

      </form>

      <p className="muted center small">
        Pas encore de compte ?{" "}
        <Link to="/inscription">
          S'inscrire
        </Link>
      </p>

    </div>
  );
}