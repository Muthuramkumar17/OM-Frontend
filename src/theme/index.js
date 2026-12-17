// src/theme/index.js
import { createTheme } from "@mui/material/styles";
import { getPalette } from "./palette.js";
import { typography } from "./typography.js";
import { shape } from "./shape.js";
import { getComponents } from "./components.js";

/** Build a MUI theme for a given mode ("light" or "dark"). */
export const buildTheme = (mode = "light") => {
  const palette = getPalette(mode);
  return createTheme({
    palette,
    typography,
    shape,
    components: getComponents(palette, shape, typography),
  });
};

export const createAppTheme = buildTheme;

export default buildTheme;
