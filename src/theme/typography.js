/**
 * @file typography.js
 * @description Plus Jakarta Sans for headings / buttons, Inter for body / captions.
 */

export const HEADING_FONT = "'Plus Jakarta Sans', 'Inter', system-ui, -apple-system, sans-serif";
export const BODY_FONT = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";
export const FONT_FAMILY = BODY_FONT;

const bodyText = {
  fontFamily: BODY_FONT,
  fontSize: "0.875rem",
  lineHeight: 1.5,
};

export const typography = {
  fontFamily: BODY_FONT,

  h1: {
    fontFamily: HEADING_FONT,
    fontSize: "1.75rem",
    fontWeight: 700,
    letterSpacing: "-0.02em",
    lineHeight: 1.2,
    "@media (max-width: 899.95px)": {
      fontSize: "1.375rem",
    },
  },
  h2: {
    fontFamily: HEADING_FONT,
    fontSize: "1.5rem",
    fontWeight: 700,
    letterSpacing: "-0.02em",
    lineHeight: 1.25,
    "@media (max-width: 899.95px)": {
      fontSize: "1.375rem",
    },
  },
  h3: {
    fontFamily: HEADING_FONT,
    fontSize: "1.25rem",
    fontWeight: 700,
    letterSpacing: "-0.015em",
    lineHeight: 1.3,
  },
  h4: {
    fontFamily: HEADING_FONT,
    fontSize: "1.0625rem",
    fontWeight: 600,
    lineHeight: 1.35,
  },
  h5: {
    fontFamily: HEADING_FONT,
    fontSize: "1rem",
    fontWeight: 600,
    lineHeight: 1.4,
  },
  h6: {
    fontFamily: HEADING_FONT,
    fontSize: "0.9375rem",
    fontWeight: 600,
    lineHeight: 1.4,
  },
  subtitle1: {
    fontFamily: BODY_FONT,
    fontSize: "1rem",
    fontWeight: 500,
    lineHeight: 1.5,
  },
  subtitle2: {
    fontFamily: BODY_FONT,
    fontSize: "0.9375rem",
    fontWeight: 600,
    lineHeight: 1.5,
  },
  body1: { ...bodyText },
  body2: { ...bodyText },
  caption: {
    fontFamily: BODY_FONT,
    fontSize: "0.75rem",
    fontWeight: 400,
    lineHeight: 1.5,
  },
  overline: {
    fontFamily: HEADING_FONT,
    fontSize: "0.6875rem",
    fontWeight: 600,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    lineHeight: 1.5,
  },
  button: {
    fontFamily: HEADING_FONT,
    fontWeight: 600,
    fontSize: "0.875rem",
    textTransform: "none",
  },
};

export default typography;
