import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";
import PasswordInput from "../components/PasswordInput";
import PasswordStrength from "../components/PasswordStrength";
import Select from "react-select";
import countries from "i18n-iso-countries";
import ISO6391 from "iso-639-1";
import "flag-icons/css/flag-icons.min.css";

// Liste des pays
const nomsPays = new Intl.DisplayNames(["fr"], {
  type: "region"
});

const listePays = Object.keys(countries.getAlpha2Codes())
  .map(code => ({
    value: nomsPays.of(code),
    label: nomsPays.of(code),
    code: code.toLowerCase()
  }))
  .sort((a, b) => a.label.localeCompare(b.label, "fr"));

// Liste des langues
const nomsLangues = new Intl.DisplayNames(["fr"], {
  type: "language"
});

const listeLangues = [
  ...ISO6391.getAllCodes().map(code => ({
    value: nomsLangues.of(code),
    label: nomsLangues.of(code)
  })),
  { value: "Darija", label: "Darija" },
  { value: "Tamazight", label: "Tamazight" }
].sort((a, b) => a.label.localeCompare(b.label, "fr"));

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    pseudo: "",
    nom: "",
    prenom: "",
    email: "",
    password: "",
    confirmPassword: "",
    dateNaissance: "",
    sexe: "",
    whatsapp: "",
    pays: "",
    ville: "",
    taille: "",
    statutCivil: "",
    nombreEnfants: "",
    statutProfessionnel: "",
    langues: [],
    minhaj: "",
    tenueVestimentaire: "",
    apprentissageReligieux: "",
    personnalite: "",
    projets: "",
    profilRecherche: "",
    criteresRedhibitoires: "",
    acceptePolygamie: "",
    accepteEnfants: ""
  });

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onChange = (e) => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const mismatch =
    form.confirmPassword.length > 0 &&
    form.password !== form.confirmPassword;

  const match =
    form.confirmPassword.length > 0 &&
    form.password === form.confirmPassword;

  // Date maximale : 16 ans minimum
  const dateMax = new Date();
  dateMax.setUTCFullYear(dateMax.getUTCFullYear() - 16);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    if (!form.pays || form.langues.length === 0) {
      setError("Veuillez sélectionner votre pays et vos langues.");
      return;
    }

    if (
      !["oui", "non"].includes(form.acceptePolygamie) ||
      !["oui", "non"].includes(form.accepteEnfants)
    ) {
      setError("Veuillez répondre aux questions matrimoniales.");
      return;
    }

    setSubmitting(true);

    try {
      const { confirmPassword, ...data } = form;

      await register({
        ...data,
        taille: Number(form.taille),
        nombreEnfants: Number(form.nombreEnfants),
        acceptePolygamie: form.acceptePolygamie === "oui",
        accepteEnfants: form.accepteEnfants === "oui"
      });

      navigate("/attente");

    } catch (err) {
      setError(err.message);

    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card register-card">

      <h2>Inscription</h2>

      <p className="muted">
        Ta demande sera examinée par un administrateur.
        Tous les champs sont obligatoires.
      </p>

      <form onSubmit={onSubmit}>

        {/* INFORMATIONS PERSONNELLES */}
        <section className="form-section">

          <h3>Informations personnelles</h3>

          <div className="register-grid">

            <label>
              Prénom
              <input
                name="prenom"
                value={form.prenom}
                onChange={onChange}
                required
              />
            </label>

            <label>
              Nom
              <input
                name="nom"
                value={form.nom}
                onChange={onChange}
                required
              />
            </label>

            <label>
              Pseudo
              <input
                name="pseudo"
                value={form.pseudo}
                onChange={onChange}
                required
              />
            </label>

            <label>
              Date de naissance
              <input
                type="date"
                name="dateNaissance"
                max={dateMax.toISOString().slice(0, 10)}
                value={form.dateNaissance}
                onChange={onChange}
                required
              />
            </label>

            <label>
              Sexe
              <select
                name="sexe"
                value={form.sexe}
                onChange={onChange}
                required
              >
                <option value="">Sélectionner</option>
                <option value="Homme">Homme</option>
                <option value="Femme">Femme</option>
              </select>
            </label>

            <label>
              Taille (cm)
              <input
                type="number"
                name="taille"
                min="1"
                step="1"
                placeholder="Ex : 175"
                value={form.taille}
                onChange={onChange}
                required
              />
            </label>

            <div className="select-field">

              <label htmlFor="pays">
                Pays de résidence
              </label>

              <Select
                inputId="pays"
                classNamePrefix="custom-select"
                options={listePays}
                placeholder="Rechercher un pays..."
                noOptionsMessage={() => "Aucun pays trouvé"}
                value={listePays.find(
                  pays => pays.value === form.pays
                ) || null}
                onChange={option => setForm(prev => ({
                  ...prev,
                  pays: option?.value || ""
                }))}
                formatOptionLabel={option => (
                  <span className="country-option">
                    <span
                      className={`fi fi-${option.code}`}
                      aria-hidden="true"
                    />
                    {option.label}
                  </span>
                )}
                required
              />

            </div>

            <label>
              Ville
              <input
                name="ville"
                value={form.ville}
                onChange={onChange}
                required
              />
            </label>

            <label>
              Numéro WhatsApp
              <input
                type="tel"
                name="whatsapp"
                placeholder="+33..."
                value={form.whatsapp}
                onChange={onChange}
                required
              />
              <span className="field-note">
                Visible uniquement par les administrateurs.
              </span>
            </label>

            <label>
              Adresse e-mail
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={onChange}
                required
              />
            </label>

          </div>

        </section>

        {/* SITUATION PERSONNELLE */}
        <section className="form-section">

          <h3>Situation personnelle</h3>

          <div className="register-grid">

            <label>
              Statut civil
              <select
                name="statutCivil"
                value={form.statutCivil}
                onChange={onChange}
                required
              >
                <option value="">Sélectionner</option>
                <option>Célibataire</option>
                <option>Divorcé(e)</option>
                <option>Marié(e)</option>
                <option>Veuf/Veuve</option>
              </select>
            </label>

            <label>
              Nombre d'enfants
              <input
                type="number"
                name="nombreEnfants"
                min="0"
                step="1"
                value={form.nombreEnfants}
                onChange={onChange}
                required
              />
            </label>

            <label>
              Statut professionnel
              <select
                name="statutProfessionnel"
                value={form.statutProfessionnel}
                onChange={onChange}
                required
              >
                <option value="">Sélectionner</option>
                <option>Salarié(e)</option>
                <option>Indépendant(e)</option>
                <option>Étudiant(e)</option>
                <option>Au foyer</option>
                <option>Sans emploi</option>
                <option>Retraité(e)</option>
                <option>Autre</option>
              </select>
            </label>

            <div className="select-field">

              <label htmlFor="langues">
                Langues parlées
              </label>

              <Select
                inputId="langues"
                classNamePrefix="custom-select"
                isMulti
                options={listeLangues}
                placeholder="Choisir les langues..."
                noOptionsMessage={() => "Aucune langue trouvée"}
                closeMenuOnSelect={false}
                value={listeLangues.filter(langue =>
                  form.langues.includes(langue.value)
                )}
                onChange={options => setForm(prev => ({
                  ...prev,
                  langues: options.map(option => option.value)
                }))}
                required
              />

            </div>

          </div>

        </section>

        {/* RELIGION ET PRATIQUE */}
        <section className="form-section">

          <h3>Religion et pratique</h3>

          <label>
            Minhaj
            <input
              name="minhaj"
              value={form.minhaj}
              onChange={onChange}
              required
            />
          </label>

          <label>
            Tenue vestimentaire
            <textarea
              name="tenueVestimentaire"
              value={form.tenueVestimentaire}
              onChange={onChange}
              rows="3"
              required
            />
          </label>

          <label>
            Apprentissage religieux
            <textarea
              name="apprentissageReligieux"
              placeholder="Les cours que vous avez suivis ou que vous suivez..."
              value={form.apprentissageReligieux}
              onChange={onChange}
              rows="4"
              required
            />
          </label>

        </section>

        {/* PERSONNALITÉ ET PROJETS */}
        <section className="form-section">

          <h3>Personnalité et projets</h3>

          <label>
            Personnalité
            <textarea
              name="personnalite"
              placeholder="Décrivez vos traits de caractère, vos qualités et vos défauts..."
              value={form.personnalite}
              onChange={onChange}
              rows="5"
              required
            />
          </label>

          <label>
            Projets
            <textarea
              name="projets"
              placeholder="Quels sont vos projets à venir inshaAllah ?"
              value={form.projets}
              onChange={onChange}
              rows="4"
              required
            />
          </label>

        </section>

        {/* RECHERCHE MATRIMONIALE */}
        <section className="form-section">

          <h3>Recherche matrimoniale</h3>

          <fieldset className="radio-field">

            <legend>Accepte la polygamie</legend>

            <div className="radio-group">

              <label>
                <input
                  type="radio"
                  name="acceptePolygamie"
                  value="oui"
                  checked={form.acceptePolygamie === "oui"}
                  onChange={onChange}
                  required
                />
                Oui
              </label>

              <label>
                <input
                  type="radio"
                  name="acceptePolygamie"
                  value="non"
                  checked={form.acceptePolygamie === "non"}
                  onChange={onChange}
                  required
                />
                Non
              </label>

            </div>

          </fieldset>

          <fieldset className="radio-field">

            <legend>Accepte les enfants</legend>

            <div className="radio-group">

              <label>
                <input
                  type="radio"
                  name="accepteEnfants"
                  value="oui"
                  checked={form.accepteEnfants === "oui"}
                  onChange={onChange}
                  required
                />
                Oui
              </label>

              <label>
                <input
                  type="radio"
                  name="accepteEnfants"
                  value="non"
                  checked={form.accepteEnfants === "non"}
                  onChange={onChange}
                  required
                />
                Non
              </label>

            </div>

          </fieldset>

          <label>
            Profil recherché
            <textarea
              name="profilRecherche"
              placeholder="Décrivez le profil de la personne recherchée..."
              value={form.profilRecherche}
              onChange={onChange}
              rows="5"
              required
            />
          </label>

          <label>
            Critères rédhibitoires
            <textarea
              name="criteresRedhibitoires"
              placeholder="Quels sont vos critères non négociables ?"
              value={form.criteresRedhibitoires}
              onChange={onChange}
              rows="4"
              required
            />
          </label>

        </section>

        {/* SÉCURITÉ DU COMPTE */}
        <section className="form-section">

          <h3>Sécurité du compte</h3>

          <label>
            Mot de passe (8 caractères minimum)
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
              className={
                mismatch ? "input-error" : match ? "input-ok" : ""
              }
              required
            />
          </label>

          {mismatch && (
            <p className="field-error">
              Les mots de passe ne correspondent pas.
            </p>
          )}

          {match && (
            <p className="field-ok">
              Les mots de passe correspondent.
            </p>
          )}

        </section>

        {error && (
          <p className="alert alert-error">{error}</p>
        )}

        <button
          className="btn btn-primary btn-block"
          disabled={submitting || mismatch}
        >
          {submitting
            ? "Envoi..."
            : "Envoyer ma demande d'inscription"}
        </button>

      </form>

      <p className="muted center small">
        Déjà un compte ? <Link to="/connexion">Se connecter</Link>
      </p>

    </div>
  );
}