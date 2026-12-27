import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity, Modal, ActivityIndicator, KeyboardAvoidingView, ScrollView, type TextInputInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { type ThemeColors, useTheme } from '../../context/ThemeContext';
import { auth } from '../../firebaseConfig';
import { borrarCredenciales, guardarCredenciales, leerCredenciales } from '../../services/credenciales';
import LogoGimnasio from '../../components/ui/LogoGimnasio';

/** Margen de la pantalla alrededor del formulario. */
const MARGEN = 12;

export default function LoginScreen() {
  const { colors, temaMes } = useTheme();
  const styles = getStyles(colors);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  // "Recordar usuario y contraseña": se guardan cifrados en el teléfono (services/credenciales.ts)
  const [recordar, setRecordar] = useState(false);
  const [hayGuardadas, setHayGuardadas] = useState(false);
  // La contraseña precargada no se puede ver con el ojo: en un teléfono compartido, cualquiera
  // podría leerla tras un cierre de sesión. El ojo vuelve cuando se borra el campo.
  const [passwordGuardada, setPasswordGuardada] = useState(false);
  // Si el usuario ya empezó a escribir, la precarga no pisa lo escrito.
  const camposEditados = useRef(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  // El estado solo cambia en el siguiente render; la ref bloquea al instante un segundo
  // envío hecho en el mismo momento (tecla "Ir" + botón "Ingresar").
  const loginInFlight = useRef(false);
  const passwordRef = useRef<TextInputInstance>(null);

  // Restablecer contraseña
  const [isResetVisible, setIsResetVisible] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [isSendingReset, setIsSendingReset] = useState(false);

  // Si hay usuario y contraseña guardados, se precargan (solo hay que tocar "Ingresar").
  useEffect(() => {
    let cancelado = false;
    leerCredenciales().then((guardadas) => {
      if (cancelado || !guardadas) return;
      setHayGuardadas(true);
      if (camposEditados.current) return;
      setEmail(guardadas.email);
      setPassword(guardadas.password);
      setPasswordGuardada(true);
      setMostrarPassword(false);
      setRecordar(true);
    });
    return () => { cancelado = true; };
  }, []);

  const cambiarEmail = (texto: string) => {
    camposEditados.current = true;
    setEmail(texto);
  };
  const cambiarPassword = (texto: string) => {
    camposEditados.current = true;
    setPassword(texto);
    if (texto === '') setPasswordGuardada(false);
  };

  const handleOlvidarCredenciales = async () => {
    const borradas = await borrarCredenciales();
    if (!borradas) return Alert.alert("Error", "No se pudieron borrar los datos guardados.");
    setEmail('');
    setPassword('');
    setPasswordGuardada(false);
    setRecordar(false);
    setHayGuardadas(false);
    Alert.alert("Datos borrados", "Se borraron el usuario y la contraseña guardados en este teléfono.");
  };

  const openResetModal = () => {
    setResetEmail(email.trim()); // Se precarga el correo escrito en el login
    setIsResetVisible(true);
  };

  const closeResetModal = () => {
    if (isSendingReset) return;
    setIsResetVisible(false);
  };

  const handleSendReset = async () => {
    const cleanEmail = resetEmail.trim();
    if (cleanEmail === '') {
      return Alert.alert("Error", "Ingresa el correo de tu cuenta.");
    }
    // Mensaje neutro: no se revela si el correo está registrado o no.
    const successMessage = `Si existe una cuenta con ${cleanEmail}, te enviamos un enlace para restablecer tu contraseña. Revisa tu bandeja de entrada y la carpeta de spam.`;
    setIsSendingReset(true);
    try {
      // El texto y el idioma del correo salen de la plantilla de Firebase Console
      // (Authentication → Templates). No se fija auth.languageCode para no reemplazar
      // la plantilla personalizada por la estándar de Firebase.
      await sendPasswordResetEmail(auth, cleanEmail);
      setIsResetVisible(false);
      Alert.alert("Correo enviado", successMessage);
    } catch (error: any) {
      console.log('Error al enviar el correo de restablecimiento:', error.code);
      switch (error.code) {
        case 'auth/user-not-found':
          setIsResetVisible(false);
          Alert.alert("Correo enviado", successMessage);
          break;
        case 'auth/invalid-email':
          Alert.alert("Error", "El formato del correo no es válido.");
          break;
        case 'auth/too-many-requests':
          Alert.alert("Error", "Demasiadas solicitudes. Espera unos minutos e inténtalo de nuevo.");
          break;
        case 'auth/network-request-failed':
          Alert.alert("Error", "No hay conexión a internet. Revisa tu conexión e inténtalo de nuevo.");
          break;
        default:
          Alert.alert("Error", "No se pudo enviar el correo. Inténtalo de nuevo.");
      }
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleLogin = () => {
    // Evita un segundo intento mientras se procesa el primero (botón + tecla "Ir" del teclado)
    if (loginInFlight.current) return;
    // Se limpia el correo: el autocompletado del teclado suele añadir un espacio al final
    const cleanEmail = email.trim();
    if (cleanEmail === '' || password.trim() === '') {
        return Alert.alert("Error", "Por favor, ingresa tu correo y contraseña.");
    }
    loginInFlight.current = true;
    setIsLoggingIn(true);
    signInWithEmailAndPassword(auth, cleanEmail, password)
      .then(async () => {
        // Solo se guarda lo que permitió entrar; si se desmarcó "Recordar", se borra lo anterior.
        // La sesión ya está iniciada: si falla, solo se avisa.
        if (recordar) {
          if (!(await guardarCredenciales({ email: cleanEmail, password }))) {
            Alert.alert("Aviso", "Se inició sesión, pero no se pudieron guardar el usuario y la contraseña en este teléfono.");
          }
        } else if (hayGuardadas && !(await borrarCredenciales())) {
          Alert.alert("Aviso", "Se inició sesión, pero no se pudieron borrar el usuario y la contraseña guardados.");
        }
      })
      .catch(error => {
        console.log('Error de inicio de sesión:', error.code);
        let message = "El correo o la contraseña son incorrectos. Por favor, inténtalo de nuevo.";
        switch (error.code) {
          case 'auth/too-many-requests':
            message = "Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.";
            break;
          case 'auth/network-request-failed':
            message = "No hay conexión a internet. Revisa tu conexión e inténtalo de nuevo.";
            break;
          case 'auth/invalid-email':
            message = "El formato del correo no es válido.";
            break;
          case 'auth/user-disabled':
            message = "Esta cuenta ha sido deshabilitada.";
            break;
        }
        Alert.alert("Error de Acceso", message);
      })
      .finally(() => {
        loginInFlight.current = false;
        setIsLoggingIn(false);
      });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Al abrir el teclado el formulario sube y se puede desplazar, así no tapa los campos
          ni el botón en pantallas pequeñas. "padding" funciona en iOS y en Android
          (con la pantalla completa obligatoria desde SDK 54). */}
      <KeyboardAvoidingView behavior="padding" style={styles.keyboardAvoider}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <LogoGimnasio tamano={72} style={styles.logo} />
            <Text style={styles.title}>
              {temaMes ? `${temaMes.emoji} Acceso Coach ${temaMes.emoji}` : 'Acceso Coach'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Correo electrónico"
              placeholderTextColor={colors.textSecondary}
              value={email}
              onChangeText={cambiarEmail}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              keyboardType="email-address"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <View style={styles.passwordContainer}>
              <TextInput
                ref={passwordRef}
                style={styles.passwordInput}
                placeholder="Contraseña"
                placeholderTextColor={colors.textSecondary}
                value={password}
                onChangeText={cambiarPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="password"
                textContentType="password"
                secureTextEntry={passwordGuardada || !mostrarPassword}
                returnKeyType="go"
                onSubmitEditing={handleLogin}
              />
              {passwordGuardada ? (
                <View style={styles.eyeButton} accessibilityLabel="Contraseña guardada">
                  <Ionicons name="lock-closed-outline" size={20} color={colors.textSecondary} />
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setMostrarPassword((visible) => !visible)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  <Ionicons name={mostrarPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={colors.textSecondary} />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity
              style={styles.rememberRow}
              onPress={() => setRecordar((valor) => !valor)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: recordar }}
            >
              <Ionicons name={recordar ? 'checkbox' : 'square-outline'} size={22} color={recordar ? colors.primary : colors.textSecondary} />
              <Text style={styles.rememberText}>Recordar usuario y contraseña</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.forgotLink} onPress={openResetModal}>
              <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.button, isLoggingIn && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={isLoggingIn}
            >
              {isLoggingIn
                ? <ActivityIndicator color="white" />
                : <Text style={styles.buttonText}>Ingresar</Text>}
            </TouchableOpacity>
            {/* Siempre ocupa su lugar (invisible si no hay nada guardado): así el formulario no
                cambia de alto al leer lo guardado. */}
            <TouchableOpacity
              style={[styles.forgetSavedLink, !hayGuardadas && styles.oculto]}
              onPress={handleOlvidarCredenciales}
              disabled={isLoggingIn || !hayGuardadas}
              accessibilityElementsHidden={!hayGuardadas}
              importantForAccessibility={hayGuardadas ? 'auto' : 'no-hide-descendants'}
            >
              <Text style={styles.forgetSavedText}>Borrar usuario y contraseña guardados</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={isResetVisible}
        transparent
        animationType="fade"
        onRequestClose={closeResetModal}
      >
        <KeyboardAvoidingView behavior="padding" style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Restablecer contraseña</Text>
            <Text style={styles.modalText}>
              Ingresa el correo de tu cuenta y te enviaremos un enlace para crear una nueva contraseña.
            </Text>
            <TextInput
              style={styles.input}
              placeholder="Correo electrónico"
              placeholderTextColor={colors.textSecondary}
              value={resetEmail}
              onChangeText={setResetEmail}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              keyboardType="email-address"
              editable={!isSendingReset}
              onSubmitEditing={handleSendReset}
              returnKeyType="send"
            />
            <TouchableOpacity
              style={[styles.button, isSendingReset && styles.buttonDisabled]}
              onPress={handleSendReset}
              disabled={isSendingReset}
            >
              {isSendingReset
                ? <ActivityIndicator color="white" />
                : <Text style={styles.buttonText}>Enviar enlace</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={closeResetModal} disabled={isSendingReset}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const getStyles = (colors: ThemeColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardAvoider: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: MARGEN,
  },
  content: {
    backgroundColor: colors.card,
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderRadius: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  logo: {
    alignSelf: 'center',
    marginBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 18,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 14,
    color: colors.text,
    backgroundColor: colors.background,
    fontSize: 16,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    marginBottom: 14,
    backgroundColor: colors.background,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    paddingLeft: 15,
    color: colors.text,
    fontSize: 16,
  },
  eyeButton: {
    paddingHorizontal: 12,
    height: '100%',
    justifyContent: 'center',
  },
  button: {
      backgroundColor: colors.primary,
      paddingVertical: 15,
      borderRadius: 8,
      alignItems: 'center',
  },
  buttonText: {
      color: 'white',
      fontWeight: 'bold',
      fontSize: 16,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingVertical: 4,
    marginBottom: 6,
  },
  rememberText: {
    color: colors.text,
    fontSize: 14,
    marginLeft: 8,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: 14,
    paddingVertical: 4,
  },
  forgetSavedLink: {
    alignSelf: 'center',
    marginTop: 16,
    paddingVertical: 4,
  },
  oculto: {
    opacity: 0,
  },
  forgetSavedText: {
    color: colors.textSecondary,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  forgotText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.card,
    padding: 25,
    borderRadius: 15,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  modalText: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  cancelButton: {
    marginTop: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelText: {
    color: colors.textSecondary,
    fontSize: 16,
  },
  signupContainer: {
    marginTop: 20,
    alignItems: 'center',
  },
  linkText: {
    color: colors.primary,
    fontSize: 16,
  },
});
