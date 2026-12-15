const storageKey = "shk.theme";
const themeAttribute = "data-theme";
const explicitThemes = ["light", "dark"] as const;

export type ThemePreference = "system" | (typeof explicitThemes)[number];

function isExplicitTheme(value: unknown): value is (typeof explicitThemes)[number] {
  return explicitThemes.some((theme) => theme === value);
}

// The head script uses only fixed constants and validates storage before touching the DOM.
export const themeBootstrap = `try {
  const preference = localStorage.getItem(${JSON.stringify(storageKey)});
  if (${JSON.stringify(explicitThemes)}.includes(preference)) {
    document.documentElement.setAttribute(${JSON.stringify(themeAttribute)}, preference);
  }
} catch {
  // CSS follows the system preference when storage is unavailable.
}`;

// The applied attribute also reflects choices made while storage is unavailable.
export function readThemePreference(): ThemePreference {
  const preference = typeof document === "undefined"
    ? null
    : document.documentElement.getAttribute(themeAttribute);

  return isExplicitTheme(preference) ? preference : "system";
}

export function applyThemePreference(preference: ThemePreference): void {
  if (typeof document === "undefined") return;

  if (isExplicitTheme(preference)) {
    document.documentElement.setAttribute(themeAttribute, preference);
  } else {
    document.documentElement.removeAttribute(themeAttribute);
  }
}

// Applying a choice succeeds for the current document even if persistence fails.
export function setThemePreference(preference: ThemePreference): boolean {
  applyThemePreference(preference);

  try {
    if (isExplicitTheme(preference)) {
      window.localStorage.setItem(storageKey, preference);
    } else {
      window.localStorage.removeItem(storageKey);
    }
    return true;
  } catch {
    return false;
  }
}

export function resetThemePreference(): boolean {
  return setThemePreference("system");
}
