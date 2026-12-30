import { useNavigate } from "react-router-dom";
import { Trans } from "react-i18next";

const LandingPage = () => {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center overflow-y-auto bg-base-100 px-4 py-6 text-base-content select-none">
      <div className="w-full max-w-2xl text-center">
        <h1 className="mb-6 break-words text-4xl font-bold sm:text-5xl">
          {" "}
          <Trans i18nKey="landing.title"></Trans>
        </h1>

        <div className="space-y-4 text-lg mb-6">
          <p className="text-base-content/70">
            <Trans i18nKey="landing.description"></Trans>
          </p>

          <div className="bg-base-200 p-6 rounded-lg my-8">
            <p className="text-xl font-semibold mb-3">
              <Trans i18nKey="landing.reasonsTitle"></Trans>
            </p>
            <ul className="text-left text-base-content/70 space-y-2">
              <li>
                <Trans i18nKey="landing.reasons.deleted"></Trans>
              </li>
              <li>
                <Trans i18nKey="landing.reasons.outdatedLink"></Trans>
              </li>
              <li>
                <Trans i18nKey="landing.reasons.incorrectId"></Trans>
              </li>
              <li>
                <Trans i18nKey="landing.reasons.historyCleared"></Trans>
              </li>
            </ul>
          </div>

          <p className="text-base-content/70 mb-8">
            <Trans i18nKey="landing.reassurance"></Trans>
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            (window.location.href = "/")
          }
          className="btn btn-info btn-lg shadow-lg"
        >
          <Trans i18nKey="landing.buttonText"></Trans>
        </button>
      </div>
    </main>
  );
};

export default LandingPage;
