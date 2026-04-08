const STORAGE_KEYS = {
  app: "retailflow-pos-state-v2",
};

export async function loadAppState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.app);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

export async function saveAppState(value) {
  window.localStorage.setItem(STORAGE_KEYS.app, JSON.stringify(value));
}
