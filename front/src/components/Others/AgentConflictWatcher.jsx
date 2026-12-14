import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";

import {
  AGENT_SERVICE_CONFLICT_EVENT,
  deleteServiceAgent,
  listServiceAgents,
} from "../../apis/agentService";
import { getAgents, removeAgent } from "../../agents/agentStore";
import { useToast } from "../../hooks/useToast";

// An open agent page starts several requests at once, so one dead agent answers
// 409 more than once. Remove it once, not once per request.
const removed = new Set();

/**
 * Drop service-managed agents that the agent service refuses to run.
 *
 * A 409 `conflict` for a failed or otherwise unusable row means this client has
 * no lifecycle control that could repair it. A queued, starting, stopping or
 * terminated row is different: those are transitions or an intentional Close,
 * and the row must stay so Continue can start it again.
 */
const AgentConflictWatcher = () => {
  const { t } = useTranslation();
  const { notifyError } = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    const onConflict = (event) => {
      const { serviceAgentId, status } = event?.detail ?? {};
      if (!serviceAgentId || removed.has(serviceAgentId)) return;
      // A transition ends on its own; deleting a healthy agent would be worse
      // than the error the caller already reports.
      // A stopped agent is kept for Continue; the data plane will answer 409
      // until it is started again, but deleting it would defeat Close.
      if (
        status === "queued" ||
        status === "starting" ||
        status === "stopping" ||
        status === "terminated"
      ) {
        return;
      }

      removed.add(serviceAgentId);
      const agent = getAgents().find(
        (row) => row.serviceAgentId === serviceAgentId,
      );
      if (agent) {
        removeAgent(agent.id);
        if (pathname === `/agent/${agent.id}`) navigate("/chat");
      }
      notifyError(
        t("agents.service_conflict_removed", {
          name: agent?.name || serviceAgentId,
          status: status || t("agents.service_conflict_unknown"),
        }),
        { autoClose: 8000 },
      );
      // The local entry is gone either way; the service call is what stops the
      // process, so it must not hold up the UI.
      void deleteServiceAgent(serviceAgentId).catch(() => {});
    };

    window.addEventListener(AGENT_SERVICE_CONFLICT_EVENT, onConflict);
    return () =>
      window.removeEventListener(AGENT_SERVICE_CONFLICT_EVENT, onConflict);
  }, [navigate, notifyError, pathname, t]);

  useEffect(() => {
    let cancelled = false;
    listServiceAgents()
      .then((rows) => {
        if (cancelled) return;
        const ids = new Set(rows.map((row) => row.id));
        for (const agent of getAgents()) {
          if (
            !agent.serviceManaged ||
            !agent.serviceAgentId ||
            ids.has(agent.serviceAgentId)
          ) {
            continue;
          }
          removeAgent(agent.id);
          if (pathname === `/agent/${agent.id}`) {
            navigate("/chat", { replace: true });
          }
        }
      })
      .catch(() => {
        // A temporary service failure must not delete local agents.
      });
    return () => {
      cancelled = true;
    };
  }, [navigate, pathname]);

  return null;
};

export default AgentConflictWatcher;
