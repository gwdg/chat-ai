import BaseModal from "../BaseModal";
import TeamMemberForm from "./TeamMemberForm";

/** Edit one team member; adding one lives in the catalogue's "Free text" tab. */
export default function TeamMemberModal({
  isOpen,
  onClose,
  workspaceId,
  participant = null,
  modelsData = [],
  localState = null,
  userData = null,
}) {
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      titleKey={participant ? "team.edit_title" : "team.add_title"}
      maxWidth="max-w-2xl"
    >
      <TeamMemberForm
        workspaceId={workspaceId}
        participant={participant}
        modelsData={modelsData}
        localState={localState}
        userData={userData}
        onSaved={onClose}
        onCancel={onClose}
      />
    </BaseModal>
  );
}
