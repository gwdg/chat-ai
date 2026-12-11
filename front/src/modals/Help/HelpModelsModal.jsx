import { Link } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import BaseModal from "../BaseModal";
import { useBrand } from "../../config/BrandProvider";
import { localizeBrandValue } from "../../config/brands";

export default function HelpModelsModal({ isOpen, onClose }) {
  const { i18n } = useTranslation();
  const { brand } = useBrand();
  const docsUrl = localizeBrandValue(brand?.links?.docs, i18n.language);

  return (
    <BaseModal isOpen={isOpen} onClose={onClose} titleKey="help.title">
      <p className="text-base-content text-sm">
        <Trans i18nKey="help.models"></Trans>{" "}
            {/* Move the link inside the paragraph */}
            <Link
              to={docsUrl}
              target="_blank"
              className="text-accent underline text-sm"
            >
              Link
            </Link>
      </p>
    </BaseModal>
  );
}
