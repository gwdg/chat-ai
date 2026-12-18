import { Edit } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function EditButton({ setEditMode }) {
    const { t } = useTranslation();
    // Function to handle editing message
    const handleEdit = () => {
        setEditMode(true);
    };

    return (
        <button
            type="button"
            onClick={handleEdit}
            aria-label={t("common.edit_message")}
            title={t("common.edit_message")}
        >
            {" "}
            <Edit
                aria-hidden="true"
                className="h-[18px] w-[18px] cursor-pointer text-accent"
            />
        </button>
    );
}
