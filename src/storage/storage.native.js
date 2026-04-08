import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "retailflow-pos-state-v2";

export async function loadAppState() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

export async function saveAppState(value) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(value));
}
