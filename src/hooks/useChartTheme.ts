import { useTheme } from "next-themes";

// Charts are drawn on a canvas so they can't use the css theme colors.
// The backgrounds match --card in globals.css.
export function useChartTheme() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return {
    theme: isDark ? "dark" : undefined,
    backgroundColor: isDark ? "#132638" : "#ffffff",
    titleColor: isDark ? "#edf4fa" : "#333",
  };
}
