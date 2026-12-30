// The store's own time zone, so server and browser show the same date.
const locale = "en-IE";
const timeZone = "Europe/Lisbon";

const dateFormat = new Intl.DateTimeFormat(locale, {
  dateStyle: "long",
  timeZone,
});

const dateTimeFormat = new Intl.DateTimeFormat(locale, {
  dateStyle: "long",
  timeStyle: "short",
  timeZone,
});

export function formatDate(date: Date) {
  return dateFormat.format(date);
}

export function formatDateTime(date: Date) {
  return dateTimeFormat.format(date);
}
