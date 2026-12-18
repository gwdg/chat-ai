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
            title={t("common.edit_message")}
            aria-label={t("common.edit_message")}
            className=" h-[18px] w-[18px] cursor-pointer"
        >
            {" "}
            <Edit
                aria-hidden="true"
                className="opacity-25 group-hover:opacity-100 transition-opacity duration-300 h-[18px] w-[18px] cursor-pointer text-accent"
            />
        </button>
    );
}
