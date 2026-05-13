/** Derive a friendly default display name from an email local-part. */
export function displayNameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "speaker";
  const words = local.replace(/[.+_-]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const titled = words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");
  return titled.length >= 2 ? titled : "Speaker";
}
