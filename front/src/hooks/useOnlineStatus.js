import { useEffect, useState } from "react";

/**
 * `navigator.onLine`, kept in sync with the browser events. The course page
 * uses it to say that learning pages, material and the local quiz still work
 * while adaptive recommendations and teaching analytics need the service.
 */
export function useOnlineStatus() {
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine !== false,
  );

  useEffect(() => {
    const update = () => setOnline(navigator.onLine !== false);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return online;
}
