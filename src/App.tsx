import { useRoute } from "./lib/router";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import RequestCampaign from "./pages/RequestCampaign";
import JoinPublisher from "./pages/JoinPublisher";

export default function App() {
  const route = useRoute();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-black"
      >
        انتقل إلى المحتوى
      </a>
      <Header page={route.page} />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {route.page === "home" && <Home />}
        {route.page === "request-campaign" && <RequestCampaign />}
        {route.page === "join-publisher" && <JoinPublisher />}
      </main>
      <Footer />
    </div>
  );
}
