// Web has no keychain: the token stays in the app's own storage for this site (cleared on sign-out).
export const getSecureToken = async (): Promise<string | null> => null;
export const setSecureToken = async (_t: string | null) => {};
export const TOKEN_IN_APP_STORAGE = true;
