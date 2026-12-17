/**
 * @file Loader.jsx
 * @description Simple rotating blue circular spinner with "Loading..." text.
 */
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

/** Renders a centered blue circular spinner with "Loading..." text. */
export const Loader = ({ fullScreen = true, minHeight }) => (
  <Box
    role="status"
    aria-label="Loading"
    sx={{
      minHeight: minHeight ?? (fullScreen ? "100vh" : 200),
      width: "100%",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      p: 3,
      ...(fullScreen ? { bgcolor: "background.default" } : null),
    }}
  >
    <Stack alignItems="center" spacing={1.5}>
      <CircularProgress size={32} thickness={4} sx={{ color: "#1976d2" }} aria-hidden="true" />
      <Typography variant="body2" color="text.secondary">
        Loading...
      </Typography>
    </Stack>
  </Box>
);

export default Loader;
