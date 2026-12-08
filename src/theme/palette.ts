export const lightMood = ["#C5C0DC", "#C5D0DC", "#C9D9CF", "#F0D7A4", "#F3B98A"] as const;
export const darkMood = ["#8E8AB8", "#8EABC4", "#8FB8A8", "#E2C07A", "#E8A878"] as const;

export const palette = {
  light: {
    canvas: "#F4F0E8",
    surface: "#FFFCF7",
    surfaceEnd: "#F4EBDD",
    moodStart: "#FCF4E5",
    moodEnd: "#F6E5C4",
    ink: "#1E1A16",
    secondary: "#5E564C",
    tertiary: "#706860",
    line: "#E3DCD0",
    sunken: "#E7E1D6",
    action: "#1E1A16",
    onAction: "#FFFCF7",
    scrim: "#1E1A16",
    mood: lightMood,
    moodStroke: darkMood,
    empty: "#EFEAE1",
    future: "#F7F4EE",
  },
  dark: {
    canvas: "#13110E",
    surface: "#2A251F",
    surfaceEnd: "#1A1714",
    moodStart: "#453C2C",
    moodEnd: "#736343",
    ink: "#F4EFE7",
    secondary: "#D4CBBE",
    tertiary: "#A3988A",
    line: "#3C362F",
    sunken: "#2A261F",
    action: "#F4EFE7",
    onAction: "#171410",
    scrim: "#1E1A16",
    mood: darkMood,
    moodStroke: lightMood,
    empty: "#2C2823",
    future: "#1A1815",
  },
} as const;

export type AppPalette = (typeof palette)["light"] | (typeof palette)["dark"];
