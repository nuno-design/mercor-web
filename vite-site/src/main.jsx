import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter/opsz.css";
import "@fontsource-variable/geist/wght.css";
import "@fontsource-variable/lora";
import "@fontsource-variable/petrona";
import "@fontsource-variable/eb-garamond";
import "@fontsource/zilla-slab";
import "@fontsource/cambo";
import "@fontsource/goudy-bookletter-1911";
import "@fontsource/karma";
import "@fontsource-variable/crimson-pro";
import "@fontsource/spectral";
import App from "./App.jsx";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
