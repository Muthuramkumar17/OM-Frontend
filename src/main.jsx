/**
 * @file main.jsx
 * @description Application bootstrap: router, theme, auth, and notifier providers.
 */
import { Component, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import ErrorOutlineRounded from "@mui/icons-material/ErrorOutlineRounded";
import RefreshRounded from "@mui/icons-material/RefreshRounded";
import ThemeModeProvider from "./context/ThemeModeContext.jsx";
import AuthProvider from "./context/AuthContext.jsx";
import NotifierProvider from "./context/NotifierContext.jsx";
import App from "./App.jsx";

const router = createBrowserRouter([{ path: "*", element: <App /> }]);

class AppErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Application render error:", error, errorInfo);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <Box
        role="alert"
        sx={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          p: { xs: 2, sm: 3 },
          bgcolor: "background.default",
          backgroundImage: (theme) => theme.palette.gradients.nav,
        }}
      >
        <Paper
          elevation={0}
          sx={{
            width: "min(100%, 560px)",
            p: { xs: 3, sm: 5 },
            border: 1,
            borderColor: "divider",
            borderRadius: "20px",
            bgcolor: "background.paper",
            boxShadow: (theme) => theme.palette.shadows.raised,
          }}
        >
          <Stack spacing={2.5} alignItems="center" textAlign="center">
            <Box sx={{ display: "grid", placeItems: "center", width: 68, height: 68, borderRadius: "18px", color: "error.main", bgcolor: (theme) => theme.palette.tint.neutral }}>
              <ErrorOutlineRounded sx={{ fontSize: 38 }} />
            </Box>
            <Stack spacing={0.75}>
              <Typography variant="h4">Unable to load the application</Typography>
              <Typography variant="body2" color="text.secondary">Something went wrong while preparing this page. You can reload and try again.</Typography>
            </Stack>
            <Box sx={{ width: "100%", p: 1.5, borderRadius: "12px", bgcolor: (theme) => theme.palette.tint.neutral, color: "text.secondary", textAlign: "left", overflowWrap: "anywhere" }}>
              <Typography variant="caption">{this.state.error.message || "An unexpected error occurred."}</Typography>
            </Box>
            <Button variant="contained" startIcon={<RefreshRounded />} onClick={() => window.location.reload()} sx={{ minWidth: 132 }}>
              Reload
            </Button>
          </Stack>
        </Paper>
      </Box>
    );
  }
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeModeProvider>
      <AppErrorBoundary>
        <AuthProvider>
          <NotifierProvider>
            <RouterProvider router={router} />
          </NotifierProvider>
        </AuthProvider>
      </AppErrorBoundary>
    </ThemeModeProvider>
  </StrictMode>
);
