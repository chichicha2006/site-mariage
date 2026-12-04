export function getStrength(password) {
  if (!password) return { level: 0, label: "", key: "" };

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (password.length < 8 || score <= 2) return { level: 1, label: "Faible", key: "weak" };
  if (score === 3) return { level: 2, label: "Moyen", key: "medium" };
  return { level: 3, label: "Fort", key: "strong" };
}

export default function PasswordStrength({ password }) {
  const { level, label, key } = getStrength(password);
  if (!password) return null;

  return (
    <div className="strength">
      <div className="strength-bars">
        {[1, 2, 3].map((n) => (
          <span key={n} className={`strength-bar ${n <= level ? key : ""}`} />
        ))}
      </div>
      <span className={`strength-label ${key}`}>{label}</span>
      {key === "weak" && (
        <p className="strength-hint">
          Utilise au moins 8 caractères, avec majuscules, chiffres et symboles.
        </p>
      )}
    </div>
  );
}