// Usuario y contraseña recordados en este teléfono para no escribirlos en cada inicio de sesión.
// SecureStore los guarda cifrados con una clave del sistema (Android Keystore); no se envían a
// Firebase ni se guardan en AsyncStorage, que es texto sin cifrar.
import * as SecureStore from 'expo-secure-store';

const CLAVE_EMAIL = 'login_email';
const CLAVE_PASSWORD = 'login_password';

export type Credenciales = { email: string; password: string };

/** Borra lo guardado. Devuelve false si no se pudo. */
export const borrarCredenciales = async (): Promise<boolean> => {
  try {
    await Promise.all([SecureStore.deleteItemAsync(CLAVE_EMAIL), SecureStore.deleteItemAsync(CLAVE_PASSWORD)]);
    return true;
  } catch (error) {
    console.warn('No se pudieron borrar las credenciales guardadas:', error);
    return false;
  }
};

/** Lo guardado, o null si no hay nada (o no se puede leer). */
export const leerCredenciales = async (): Promise<Credenciales | null> => {
  try {
    const [email, password] = await Promise.all([
      SecureStore.getItemAsync(CLAVE_EMAIL),
      SecureStore.getItemAsync(CLAVE_PASSWORD),
    ]);
    return email && password ? { email, password } : null;
  } catch (error) {
    // Puede pasar si la clave de cifrado del sistema cambió (p. ej. al restaurar un respaldo
    // en otro teléfono): lo guardado ya no se puede descifrar, así que se descarta.
    console.warn('No se pudieron leer las credenciales guardadas:', error);
    await borrarCredenciales();
    return null;
  }
};

/** Guarda el usuario y la contraseña. Devuelve false si no se pudo. */
export const guardarCredenciales = async ({ email, password }: Credenciales): Promise<boolean> => {
  try {
    await SecureStore.setItemAsync(CLAVE_EMAIL, email);
    await SecureStore.setItemAsync(CLAVE_PASSWORD, password);
    return true;
  } catch (error) {
    console.warn('No se pudieron guardar las credenciales:', error);
    return false;
  }
};
