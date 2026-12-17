/**
 * @file login.styles.js
 * @description Login page layout.
 */
import { styled } from "@mui/material/styles";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";

export const LoginShell = styled(Box)(({ theme }) => ({
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: theme.spacing(3),
  backgroundImage: theme.palette.gradients.hero,
}));

export const LoginCard = styled(Paper)(({ theme }) => ({
  width: "100%",
  maxWidth: 420,
  padding: theme.spacing(4),
  borderRadius: theme.shape.borderRadiusXl,
  boxShadow: theme.palette.shadows.pop,
  "& .MuiButton-contained": { minHeight: 46, fontSize: "0.9375rem" },
}));

export const LoginForm = styled(Stack)(({ theme }) => ({
  gap: theme.spacing(2),
  marginTop: theme.spacing(3),
}));
