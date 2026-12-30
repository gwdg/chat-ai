import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { Trans } from "react-i18next";
import { persistor } from "../Redux/store/store";
import { setLastConversation, selectLastConversation } from "../Redux/reducers/lastConversationSlice";

const NotFoundPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const lastConversation = useSelector(selectLastConversation);
  const handleGoToChat = async () => {
    // Force persistence to ensure other tabs see this change
    dispatch(setLastConversation(null));
    await persistor.flush();
    // Go to empty chat
    navigate(`/chat`);
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center overflow-y-auto bg-base-100 px-4 py-6 text-base-content">
      <div className="w-full max-w-2xl text-center">
        <h1 className="mb-6 break-words text-4xl font-bold sm:text-5xl">
          <Trans i18nKey="not_found.title" />
        </h1>

        <div className="space-y-4 text-lg mb-6">
          <p className="text-base-content/70">
            <Trans i18nKey="not_found.description" />
          </p>

          <div className="bg-base-200 p-6 rounded-lg my-8">
            <p className="text-xl font-semibold mb-3">
              <Trans i18nKey="not_found.reasonsTitle" />
            </p>
            <ul className="text-left text-base-content/70 space-y-2">
              <li>
                <Trans i18nKey="not_found.reasons.deleted" />
              </li>
              <li>
                <Trans i18nKey="not_found.reasons.outdatedLink" />
              </li>
              <li>
                <Trans i18nKey="not_found.reasons.incorrectId" />
              </li>
              <li>
                <Trans i18nKey="not_found.reasons.historyCleared" />
              </li>
            </ul>
          </div>

          <p className="text-base-content/70 mb-8">
            <Trans i18nKey="not_found.reassurance" />
          </p>
        </div>

        <button
          type="button"
          onClick={handleGoToChat}
          className="btn btn-info btn-lg shadow-lg"
        >
          <Trans i18nKey="not_found.buttonText" />
        </button>
      </div>
    </main>
  );
};

export default NotFoundPage;
