/** An invite / partner code: 3–32 lowercase letters, digits and dashes (shared by the browser and the server). */
export const cleanCode = (s: unknown) => {
  const c = String(s ?? "").trim().toLowerCase();
  return /^[a-z0-9][a-z0-9-]{2,31}$/.test(c) ? c : "";
};
