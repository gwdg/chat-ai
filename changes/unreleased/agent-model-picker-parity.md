# Agent model picker matches the main chat and shows external-model warnings

The agent composer builds its model list from the main chat's `modelsData` (keeping description,
external flag, E2EE locks and brand policy) and only adds the OpenCode `providerID`/`modelID` needed
to select the model on the agent session. It now renders the shared `WarningExternalModel` yellow
triangle when an external model is selected, and uses the shared `DataClassificationToggle` with a
persisted per-agent `dataClassification` (plus the shared picker's safe-model filtering), so
confidential/private mode cannot select external models.
