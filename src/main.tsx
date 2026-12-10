import React from "react";
import ReactDOM from "react-dom/client";

import { setWorkerUrl } from "maplibre-gl";
import mapLibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

import App from "./app/App";
import Providers from "./app/providers";

import "./index.css";
import "maplibre-gl/dist/maplibre-gl.css";

// Required for MapLibre GL JS v6 with Vite.
setWorkerUrl(mapLibreWorkerUrl);

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found. Check index.html.");
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>
    <Providers>
      <App />
    </Providers>
  </React.StrictMode>,
);
