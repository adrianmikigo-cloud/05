import { createRoot } from "react-dom/client";
import App from "./App";
import { I18nProvider } from "./i18n";
import "./styles.css";

// Znacznik budowy widoczny w konsoli — pozwala potwierdzić, która wersja jest w przeglądarce.
console.info(`[audi-atlas] build: ${__BUILD_TIME__} (${__BUILD_SHA__})`);

createRoot(document.getElementById("root")!).render(
  <I18nProvider>
    <App />
  </I18nProvider>,
);
