export const buildFullName = ({ firstName, lastName, middleName } = {}) => {
  const parts = [firstName, middleName, lastName]
    .map((p) => String(p || "").trim())
    .filter(Boolean);
  return parts.join(" ");
};

export const splitFullName = (raw) => {
  const full = String(raw || "").trim().replace(/\s+/g, " ");
  if (!full) return { firstName: "", lastName: "", middleName: "" };

  const tokens = full.split(" ");
  if (tokens.length === 1) {
    return { firstName: tokens[0], lastName: "", middleName: "" };
  }

  return {
    firstName: tokens[0],
    lastName: tokens[tokens.length - 1],
    middleName: tokens.slice(1, tokens.length - 1).join(" "),
  };
};