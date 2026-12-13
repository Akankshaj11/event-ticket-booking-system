export const formatDate = (
  date: string
): string => {

  return new Intl.DateTimeFormat(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kolkata",
    }
  ).format(new Date(date));

};

export const formatDateTime = (
  date: string
): string => {

  return new Intl.DateTimeFormat(
    "en-IN",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    }
  ).format(new Date(date));

};

export const hasEventStarted = (
  eventDate: string
): boolean => {

  return new Date(eventDate).getTime()
    <= Date.now();

};