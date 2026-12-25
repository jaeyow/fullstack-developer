// Dates for the site. They are always read in UTC, so a post never changes its
// day with the reader's time zone. This file has no server-only imports, so the
// browser search can use it too.

export function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "22 Aug", for lists that already show the year. */
export function formatShortDate(date: string) {
  return new Date(date).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}