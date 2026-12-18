import {
  Route,
  Routes,
} from "react-router";

import NotFoundPage from "../Pages/NotFoundPage";
import LandingPage from "../Pages/LandingPage";
import ChatPage from "../Pages/ChatPage";
import MetaChatPage from "../Pages/MetaChatPage";
import TopicMasterPage from "../Pages/TopicMasterPage";
import WorkspacePage from "../Pages/WorkspacePage";
import WorkspaceFilesPage from "../Pages/WorkspaceFilesPage";
import AgentPage from "../Pages/AgentPage";
import ArcanaPage from "../Pages/ArcanaPage";
import ToolFormDemoPage from "../Pages/ToolFormDemoPage";
import BrandPage from "../Pages/BrandPage";
import SitemapPage from "../Pages/SitemapPage";
import CoursePage from "../Pages/CoursePage";
import CourseMetaChatPage from "../Pages/CourseMetaChatPage";
import { isAgentsEnabled, isArcanasEnabled } from "../utils/modules";
import { isFeatureEnabled } from "../config/deployment";

const PublicRoute = () => {
  return (
    <Routes>
      <Route path="/landing" element={<LandingPage />} />
      <Route path="/notfound" element={<NotFoundPage />} />
      <Route path="/about" element={<BrandPage page="about" titleKey="about.title" />} />
      <Route
        path="/accessibility"
        element={<BrandPage page="accessibility" titleKey="accessibility.title" />}
      />
      <Route path="/legal/terms" element={<BrandPage page="terms" titleKey="legal.terms.title" />} />
      <Route path="/legal/privacy" element={<BrandPage page="privacy" titleKey="legal.privacy.title" />} />
      <Route path="/legal/consent" element={<BrandPage page="consent" titleKey="legal.consent.title" />} />
      <Route
        path="/legal/consent/surveys"
        element={<BrandPage page="consent_surveys" titleKey="legal.consent_surveys.title" />}
      />
      <Route
        path="/legal/consent/advanced_logging"
        element={<BrandPage page="consent_advanced_logging" titleKey="legal.consent_advanced_logging.title" />}
      />
      <Route
        path="/legal/consent/survey_linking"
        element={<BrandPage page="consent_survey_linking" titleKey="legal.consent_survey_linking.title" />}
      />
      <Route
        path="/legal/consent/data_linking"
        element={<BrandPage page="consent_data_linking" titleKey="legal.consent_data_linking.title" />}
      />
      <Route path="/sitemap" element={<SitemapPage />} />
      <Route path="/course/meta" element={<CourseMetaChatPage />} />
      <Route path="/course/:courseId" element={<CoursePage />} />
      {isFeatureEnabled("meta_chat") && (
        <Route path="/meta" element={<MetaChatPage />} />
      )}
      <Route path="/topic/:topicId" element={<TopicMasterPage />} />
      {isFeatureEnabled("workspaces") && (
        <>
          <Route path="/workspace/:workspaceId" element={<WorkspacePage />} />
          <Route
            path="/workspace/:workspaceId/files"
            element={<WorkspaceFilesPage />}
          />
        </>
      )}
      {isArcanasEnabled() && (
        <Route path="/arcana/:collection" element={<ArcanaPage />} />
      )}
      {isAgentsEnabled() && (
        <Route path="/agent/:agentId" element={<AgentPage />} />
      )}
      {import.meta.env.DEV && (
        <Route path="/dev/tool-form" element={<ToolFormDemoPage />} />
      )}
      <Route path="/chat/:conversationId?" element={<ChatPage />}/>
      <Route path="/chat" element={<ChatPage />} />
      <Route path="*" element={<ChatPage />} />
      <Route path="/" element={<ChatPage />} />
    </Routes>
  );
}

export default PublicRoute;
