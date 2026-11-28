// Today's date as YYYY-MM-DD in Asia/Manila (en-CA formats as ISO order).
export const todayManila = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
