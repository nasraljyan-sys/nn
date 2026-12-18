import { useEffect, useState } from "react";

/*
  Routes are plain hashes so the site works on any static host with no server rules:
  #request-campaign and #join-publisher are pages; any other hash is a section of the home page.
*/
export type Page = "home" | "request-campaign" | "join-publisher";
const PAGES: Page[] = ["request-campaign", "join-publisher"];

export interface Route {
  page: Page;
  section: string | null;
}

function parse(): Route {
  const hash = decodeURIComponent(window.location.hash.replace(/^#/, ""));
  if ((PAGES as string[]).includes(hash)) return { page: hash as Page, section: null };
  return { page: "home", section: hash || null };
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parse);

  useEffect(() => {
    const onChange = () => setRoute(parse());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  useEffect(() => {
    if (route.page === "home" && route.section) {
      const el = document.getElementById(route.section);
      if (el) {
        el.scrollIntoView();
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [route.page, route.section]);

  return route;
}
