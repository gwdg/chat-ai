// Whether the current user may use the GWDG HPC agentic service.
//
// The service is a hidden SAIA engine service, not a chat model, so it is not
// listed in `/v1/models`. Ask the engine's agent control route instead: a 200
// means the caller is allowed and the service is reachable; a 403 is the
// entitlement answer; transport or other errors stay unknown.
//
// Four states, because "could not read the control route" is not "no":
// - `checking`  the request has not answered yet,
// - `granted`   the control route answered,
// - `denied`    the engine refused the caller with 403,
// - `unknown`   the engine is down or answered another error.
import { useEffect, useState } from "react";

import { getServiceAgentAccess } from "../apis/agentService";

export const AGENT_SERVICE_CHECKING = "checking";
export const AGENT_SERVICE_GRANTED = "granted";
export const AGENT_SERVICE_DENIED = "denied";
export const AGENT_SERVICE_UNKNOWN = "unknown";

/** @returns {"checking" | "granted" | "denied" | "unknown"} */
export function useAgentServiceAccess() {
  const [access, setAccess] = useState(AGENT_SERVICE_CHECKING);

  useEffect(() => {
    let cancelled = false;
    getServiceAgentAccess()
      .then(() => {
        if (!cancelled) setAccess(AGENT_SERVICE_GRANTED);
      })
      .catch((error) => {
        if (cancelled) return;
        setAccess(error?.status === 403 ? AGENT_SERVICE_DENIED : AGENT_SERVICE_UNKNOWN);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return access;
}
