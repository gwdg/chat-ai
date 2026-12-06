import { useCallback, useEffect, useState } from "react";

import { loadMcpServerCatalog } from "../utils/mcpCatalog";

/**
 * Loads the public MCP server catalog while `enabled` is true.
 *
 * The catalog is cached in sessionStorage for six hours, so opening the dialog
 * again is free. `reload()` bypasses the cache.
 */
export function useMcpServerCatalog({ enabled = true } = {}) {
  const [servers, setServers] = useState([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(null);
  const [partial, setPartial] = useState(false);
  const [request, setRequest] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return undefined;
    }
    let active = true;
    setLoading(true);
    setError(null);
    loadMcpServerCatalog({ force: request > 0 })
      .then((result) => {
        if (!active) return;
        setServers(result.servers);
        setPartial(Boolean(result.partial));
        setLoading(false);
      })
      .catch((reason) => {
        if (!active) return;
        setError(reason);
        setPartial(false);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [enabled, request]);

  const reload = useCallback(() => setRequest((value) => value + 1), []);

  return { servers, loading, error, partial, reload };
}
