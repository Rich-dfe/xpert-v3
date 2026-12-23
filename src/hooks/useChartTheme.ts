import { useTheme } from "next-themes";

// Charts are drawn on a canvas so they can't use the css theme colors.
// The backgrounds match --card in globals.css.
export function useChartTheme() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return {
    theme: isDark ? "dark" : undefined,
    backgroundColor: isDark ? "#29313b" : "#ffffff",
    titleColor: isDark ? "#eef1f4" : "#333",
  };
}
