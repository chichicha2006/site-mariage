// contient les filtres de recherche pour la page "Découvrir des mbres"
import Select from "react-select";
import countries from "i18n-iso-countries";
import ISO6391 from "iso-639-1";

import MemberIcon from "./MemberIcon";


// OPTIONS DES PAYS

const nomsPays = new Intl.DisplayNames(
  ["fr"],
  { type: "region" }
);

const listePays = Object.keys(
  countries.getAlpha2Codes()
)
  .map(code => ({
    value: nomsPays.of(code),
    label: nomsPays.of(code)
  }))
  .sort((a, b) =>
    a.label.localeCompare(b.label, "fr")
  );


// OPTIONS DES LANGUES

const nomsLangues = new Intl.DisplayNames(
  ["fr"],
  { type: "language" }
);

const listeLangues = [
  ...ISO6391.getAllCodes().map(code => ({
    value: nomsLangues.of(code),
    label: nomsLangues.of(code)
  })),

  {
    value: "Darija",
    label: "Darija"
  },

  {
    value: "Tamazight",
    label: "Tamazight"
  }

].sort((a, b) =>
  a.label.localeCompare(b.label, "fr")
);


// STATUTS CIVILS

const statutsCivils = [
  "Célibataire",
  "Divorcé(e)",
  "Marié(e)",
  "Veuf/Veuve"
];


// STATUTS PROFESSIONNELS

const statutsProfessionnels = [
  "Salarié(e)",
  "Indépendant(e)",
  "Étudiant(e)",
  "Au foyer",
  "Sans emploi",
  "Retraité(e)",
  "Autre"
];


// VALEURS INITIALES

export const EMPTY_FILTERS = {
  ageMin: "",
  ageMax: "",
  pays: "",
  ville: "",
  statutCivil: "",
  statutProfessionnel: "",
  nombreEnfants: "",
  tailleMin: "",
  tailleMax: "",
  langues: "",
  minhaj: "",
  accepteEnfants: "",
  acceptePolygamie: ""
};


// COMPOSANT PRINCIPAL

export default function DiscoverFilters({
  filters,
  onChange,
  onSubmit,
  onReset,
  showAdvanced,
  onToggleAdvanced,
  loading
}) {

  const update = (name, value) => {
    onChange({
      ...filters,
      [name]: value
    });
  };


  return (

    <form
      className="discover-filters"
      onSubmit={onSubmit}
    >

      <div className="discover-filter-heading">

        <MemberIcon name="list" size={22} />

        <h2>Critères de recherche</h2>

      </div>


      {/* FILTRES PRINCIPAUX */}

      <div className="discover-filter-grid">

        <label>
          Âge minimum

          <input
            type="number"
            min="18"
            max="120"
            placeholder="18 ans"
            value={filters.ageMin}
            onChange={e =>
              update("ageMin", e.target.value)
            }
          />
        </label>


        <label>
          Âge maximum

          <input
            type="number"
            min="18"
            max="120"
            placeholder="Tous"
            value={filters.ageMax}
            onChange={e =>
              update("ageMax", e.target.value)
            }
          />
        </label>


        <div className="discover-field">

          <label htmlFor="discover-country">
            Pays
          </label>

          <Select
            inputId="discover-country"
            classNamePrefix="discovery-select"
            options={listePays}
            placeholder="Tous les pays"
            isClearable
            noOptionsMessage={() =>
              "Aucun pays trouvé"
            }
            value={
              listePays.find(
                item => item.value === filters.pays
              ) || null
            }
            onChange={option =>
              update("pays", option?.value || "")
            }
          />

        </div>


        <label>
          Ville

          <input
            type="text"
            placeholder="Toutes les villes"
            value={filters.ville}
            onChange={e =>
              update("ville", e.target.value)
            }
          />
        </label>


        <label>
          Statut civil

          <select
            value={filters.statutCivil}
            onChange={e =>
              update("statutCivil", e.target.value)
            }
          >

            <option value="">Tous</option>

            {statutsCivils.map(statut => (
              <option
                key={statut}
                value={statut}
              >
                {statut}
              </option>
            ))}

          </select>

        </label>

      </div>


      {/* BOUTON FILTRES AVANCES */}

      <button
        type="button"
        className="discover-advanced-toggle"
        onClick={onToggleAdvanced}
        aria-expanded={showAdvanced}
        aria-controls="discover-advanced"
      >

        <MemberIcon name="settings" size={18} />

        <span>Filtres avancés</span>

        <span
          className={
            showAdvanced
              ? "discover-chevron rotated"
              : "discover-chevron"
          }
        >
          <MemberIcon name="down" size={18} />
        </span>

      </button>


      {/* FILTRES AVANCES */}

      {showAdvanced && (

        <div
          id="discover-advanced"
          className="discover-filter-grid discover-advanced"
        >

          <label>
            Taille minimum (cm)

            <input
              type="number"
              min="1"
              max="300"
              placeholder="Minimum"
              value={filters.tailleMin}
              onChange={e =>
                update("tailleMin", e.target.value)
              }
            />

          </label>


          <label>
            Taille maximum (cm)

            <input
              type="number"
              min="1"
              max="300"
              placeholder="Maximum"
              value={filters.tailleMax}
              onChange={e =>
                update("tailleMax", e.target.value)
              }
            />

          </label>


          <label>
            Nombre d'enfants

            <input
              type="number"
              min="0"
              max="100"
              placeholder="Indifférent"
              value={filters.nombreEnfants}
              onChange={e =>
                update(
                  "nombreEnfants",
                  e.target.value
                )
              }
            />

          </label>


          <label>
            Statut professionnel

            <select
              value={filters.statutProfessionnel}
              onChange={e =>
                update(
                  "statutProfessionnel",
                  e.target.value
                )
              }
            >

              <option value="">Tous</option>

              {statutsProfessionnels.map(statut => (
                <option
                  key={statut}
                  value={statut}
                >
                  {statut}
                </option>
              ))}

            </select>

          </label>


          <label>
            Minhaj

            <input
              type="text"
              placeholder="Indifférent"
              value={filters.minhaj}
              onChange={e =>
                update("minhaj", e.target.value)
              }
            />

          </label>


          <label>
            Accepte les enfants

            <select
              value={filters.accepteEnfants}
              onChange={e =>
                update(
                  "accepteEnfants",
                  e.target.value
                )
              }
            >
              <option value="">Indifférent</option>
              <option value="true">Oui</option>
              <option value="false">Non</option>
            </select>

          </label>


          <label>
            Accepte la polygamie

            <select
              value={filters.acceptePolygamie}
              onChange={e =>
                update(
                  "acceptePolygamie",
                  e.target.value
                )
              }
            >
              <option value="">Indifférent</option>
              <option value="true">Oui</option>
              <option value="false">Non</option>
            </select>

          </label>


          <div className="discover-field discover-language-field">

            <label htmlFor="discover-languages">
              Langues
            </label>

            <Select
              inputId="discover-languages"
              isMulti
              isClearable
              classNamePrefix="discovery-select"
              options={listeLangues}
              placeholder="Toutes les langues"
              noOptionsMessage={() =>
                "Aucune langue trouvée"
              }
              value={listeLangues.filter(langue =>
                filters.langues
                  .split(",")
                  .includes(langue.value)
              )}
              onChange={options =>
                update(
                  "langues",
                  options.map(
                    option => option.value
                  ).join(",")
                )
              }
            />

          </div>

        </div>

      )}


      {/* ACTIONS */}

      <div className="discover-filter-actions">

        <button
          type="button"
          className="discover-button discover-button-secondary"
          onClick={onReset}
        >
          Réinitialiser
        </button>

        <button
          type="submit"
          className="discover-button discover-button-primary"
          disabled={loading}
        >
          {loading
            ? "Recherche..."
            : "Rechercher"}
        </button>

      </div>

    </form>

  );
}
