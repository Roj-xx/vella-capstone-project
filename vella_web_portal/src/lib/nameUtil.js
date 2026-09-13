// Common name suffixes offered across the portal. Stored values include the
// period for Jr./Sr. (e.g. "Jr.") so the formatted full name reads naturally.
export const NAME_SUFFIXES = ["Jr.", "Sr.", "II", "III", "IV", "V"];

export const buildFullName = ({ firstName, lastName, middleName, nameSuffix } = {}) => {
  const parts = [firstName, middleName, lastName, nameSuffix]
    .map((p) => String(p || "").trim())
    .filter(Boolean);
  return parts.join(" ");
};

// Read-only avatar helper: derives initials from a full-name string but never
// touches the stored name fields. First char of the first and last tokens.
export const getInitials = (raw) => {
  if (!raw) return "—";

  const tokens = String(raw)
    .trim()
    .replace(/\s+/g, " ")
    .split(" ")
    .filter((t) => t.length > 0);

  if (tokens.length === 0) return "—";
  if (tokens.length === 1) return tokens[0].substring(0, 2).toUpperCase() || "—";

  const first = tokens[0].charAt(0);
  const last = tokens[tokens.length - 1].charAt(0);
  if (first && last) return (first + last).toUpperCase();

  return tokens[0].substring(0, 2).toUpperCase() || "—";
};