import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import { SiteFrame } from "../../app/shared/SiteFrame";
import { NotFoundPage } from "../../app/shared/NotFoundPage";
import { Example } from "./Example";
import "../../app/shared/site.css";
import "./preview.css";

declare const __REVIEW_ROUTES__: { file: string; path?: string }[];
const pages = import.meta.glob<ComponentType>("../../app/routes/*.tsx", { eager: true, import: "default" });

createRoot(document.getElementById("root")!).render(
  // The URL controls the filter input, so each keystroke must render immediately.
  <BrowserRouter useTransitions={false}>
    <SiteFrame>
      <Routes>
        <Route path="/directory-review" element={<Example />} />
        {__REVIEW_ROUTES__.map(({ file, path }) => (
          <Route key={file} path={path ?? "/"} Component={pages["../../app/" + file]} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </SiteFrame>
  </BrowserRouter>,
);
