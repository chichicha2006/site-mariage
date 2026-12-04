import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import PasswordInput from "../components/PasswordInput";
import PasswordStrength from "../components/PasswordStrength";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    pseudo: "",
    nom: "",
    prenom: "",
    age: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const mismatch = form.confirmPassword.length > 0 && form.password !== form.confirmPassword;
  const match = form.confirmPassword.length > 0 && form.password === form.confirmPassword;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setSubmitting(true);
    try {
      const { confirmPassword, ...data } = form; // on n'envoie pas la confirmation au back
      await register(data);
      navigate("/attente");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card form-card">
      <h2>Inscription</h2>
      <p className="muted">Ta demande sera examinée par un administrateur.</p>

      <form onSubmit={onSubmit}>
        <label>
          Pseudo
          <input name="pseudo" value={form.pseudo} onChange={onChange} required />
        </label>
        <div className="row">
          <label>
            Prénom
            <input name="prenom" value={form.prenom} onChange={onChange} required />
          </label>
          <label>
            Nom
            <input name="nom" value={form.nom} onChange={onChange} required />
          </label>
        </div>
        <label>
          Âge
          <input
            name="age"
            type="number"
            min="1"
            max="120"
            value={form.age}
            onChange={onChange}
            required
          />
        </label>
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={onChange} required />
        </label>

        <label>
          Mot de passe (8 caractères min.)
          <PasswordInput
            name="password"
            minLength="8"
            value={form.password}
            onChange={onChange}
            autoComplete="new-password"
            required
          />
        </label>
        <PasswordStrength password={form.password} />

        <label>
          Confirmer le mot de passe
          <PasswordInput
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={onChange}
            autoComplete="new-password"
            className={mismatch ? "input-error" : match ? "input-ok" : ""}
            required
          />
        </label>
        {mismatch && <p className="field-error">Les mots de passe ne correspondent pas.</p>}
        {match && <p className="field-ok">Les mots de passe correspondent.</p>}

        {error && <p className="alert alert-error">{error}</p>}

        <button className="btn btn-primary btn-block" disabled={submitting || mismatch}>
          {submitting ? "Envoi…" : "Envoyer ma demande"}
        </button>
      </form>

      <p className="muted center small">
        Déjà un compte ? <Link to="/connexion">Se connecter</Link>
      </p>
    </div>
  );
}