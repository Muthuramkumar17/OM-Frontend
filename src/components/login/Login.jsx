/**
 * @file Login.jsx
 * @description Focused sign-in form for the operations platform.
 */
import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import { alpha } from "@mui/material/styles";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Visibility from "@mui/icons-material/Visibility";
import VisibilityOff from "@mui/icons-material/VisibilityOff";
import { LOGIN } from "../../constants/Content.js";
import { getPermissionHomeRoute } from "../../constants/routes.js";
import { useAuth } from "../../context/AuthContext.jsx";
import jollyLogo from "../../assets/logo/Jollydark.png";

const loginTextFieldSx = {
  "& .MuiInputLabel-outlined.MuiInputLabel-shrink": {
    px: 0.5,
    bgcolor: "background.paper",
  },
  "& input::-ms-reveal, & input::-ms-clear": {
    display: "none",
  },
  "& input::-webkit-credentials-auto-fill-button": {
    visibility: "hidden",
    pointerEvents: "none",
    position: "absolute",
    right: 0,
  },
};

const Login = () => {
  const { login, user, isAuthenticated, isReady } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  if (isReady && isAuthenticated) {
    return <Navigate to={getPermissionHomeRoute(user?.roleId?.permissions)} replace />;
  }

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!email || !password) return;
    setIsBusy(true);
    setError("");
    try {
      const loggedUser = await login(email, password);
      const requested = location.state?.from?.pathname;
      const safeRequested =
        requested?.startsWith("/") &&
        !requested.startsWith("//") &&
        !requested.includes("://");
      navigate(
        safeRequested
          ? requested
          : getPermissionHomeRoute(loggedUser?.roleId?.permissions),
        { replace: true }
      );
    } catch (requestError) {
      setError(
        requestError?.response
          ? LOGIN.ERROR || "Invalid email or password. Please try again."
          : "Unable to connect to the server. Please ensure the backend is running and try again.",
      );
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        px: { xs: 2, sm: 3 },
        py: 4,
        bgcolor: "background.default",
      }}
    >
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          width: "100%",
          maxWidth: 440,
          p: { xs: 3, sm: 4 },
          bgcolor: "background.paper",
          border: 1,
          borderColor: "divider",
          borderRadius: (t) => `${t.shape.borderRadiusXl}px`,
          boxShadow: (t) => t.palette.shadows.card,
        }}
      >
        <Stack gap={3}>
          <Box
            component="img"
            src={jollyLogo}
            alt="Jolly Home Needs"
            sx={{
              height: 48,
              objectFit: "contain",
              alignSelf: "flex-start",
              filter: (t) => (t.palette.mode === "dark" ? "brightness(0) invert(1)" : "none"),
            }}
          />

          <Stack gap={1}>
            <Chip
              label="Sign In"
              size="small"
              sx={{
                alignSelf: "flex-start",
                fontWeight: 700,
                fontSize: "0.6875rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                bgcolor: (t) => t.palette.tint.primaryStrong,
                color: "primary.main",
              }}
            />
            <Typography variant="h2">
              Welcome back
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Sign in to your account to continue
            </Typography>
          </Stack>

          <Stack gap={2.25}>
            <TextField
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="username"
              autoFocus
              fullWidth
              size="medium"
              sx={loginTextFieldSx}
            />
            <TextField
              label="Password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              fullWidth
              size="medium"
              sx={loginTextFieldSx}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      onClick={() => setShowPassword((v) => !v)}
                      edge="end"
                      size="small"
                    >
                      {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />

            {error && (
              <Box
                role="alert"
                sx={{
                  px: 2,
                  py: 1.25,
                  bgcolor: (t) => alpha(t.palette.error.main, 0.09),
                  borderRadius: (t) => `${t.shape.borderRadiusMd}px`,
                  border: 1,
                  borderColor: (t) => alpha(t.palette.error.main, 0.35),
                }}
              >
                <Typography variant="body2" color="error.main" fontWeight={500}>
                  {error}
                </Typography>
              </Box>
            )}

            <Button type="submit" variant="contained" size="large" disabled={isBusy || !email || !password} fullWidth sx={{ mt: 0.5, py: 1.4 }}>
              {isBusy ? (
                <Stack direction="row" alignItems="center" justifyContent="center" spacing={1}>
                  <CircularProgress size={18} thickness={4} sx={{ color: "#1976d2" }} />
                  <span>Loading...</span>
                </Stack>
              ) : (
                "Sign in"
              )}
            </Button>
          </Stack>

          <Divider />
          <Typography variant="caption" color="text.secondary" textAlign="center">
            Jolly Home Needs — Internal Operations Platform
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
};

export default Login;
