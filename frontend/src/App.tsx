import { BrowserRouter } from "react-router-dom";

import { Toaster } from "react-hot-toast";

import AppRoutes from "./routes/AppRoutes";

export default function App() {

  return (
    <BrowserRouter>

      <AppRoutes />

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,

          style: {
            borderRadius: "12px",
            padding: "14px",
            fontSize: "14px",
          },

          success: {
            iconTheme: {
              primary: "#16a34a",
              secondary: "#ffffff",
            },
          },

          error: {
            iconTheme: {
              primary: "#dc2626",
              secondary: "#ffffff",
            },
          },
        }}
      />

    </BrowserRouter>
  );

}