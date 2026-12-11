import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, isApiConfigured } from '../api';
import { useSession } from '../auth/SessionProvider';
import { Button, Field, Notice } from '../components/ui';
import { colors, radii, spacing } from '../theme';

export default function LoginScreen() {
  const { signIn, sessionNotice } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brandMark} accessibilityLabel="Oasis Guest House">
            <Text style={styles.brandInitial}>O</Text>
          </View>
          <Text style={styles.title}>Oasis Guest House</Text>
          <Text style={styles.subtitle}>Inventario en tu bolsillo</Text>
          <View style={styles.form}>
            {sessionNotice ? <Notice message={sessionNotice} tone="info" /> : null}
            {!isApiConfigured ? (
              <Notice
                message="Configura EXPO_PUBLIC_API_URL en mobile/.env y reinicia Expo para conectar con el servidor."
                tone="info"
              />
            ) : null}
            {error ? <Notice message={error} tone="error" /> : null}
            <Field
              autoCapitalize="none"
              keyboardType="email-address"
              label="Correo electrónico"
              onChangeText={setEmail}
              placeholder="nombre@empresa.com"
              value={email}
            />
            <Field
              autoCapitalize="none"
              label="Contraseña"
              onChangeText={setPassword}
              placeholder="Tu contraseña"
              secureTextEntry
              value={password}
            />
            <Button
              disabled={!isApiConfigured || !email.trim() || !password}
              loading={submitting}
              onPress={() => void submit()}
              title="Iniciar sesión"
            />
            <Text style={styles.helper}>Usa la misma cuenta que en la aplicación web.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  keyboard: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  brandMark: {
    width: 64,
    height: 64,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.card,
    backgroundColor: colors.primarySoft,
    marginBottom: spacing.lg,
  },
  brandInitial: { color: colors.primary, fontSize: 32, fontWeight: '700' },
  title: { color: colors.text, fontSize: 24, fontWeight: '700', textAlign: 'center' },
  subtitle: {
    color: colors.muted,
    fontSize: 15,
    textAlign: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.xxl,
  },
  form: { gap: spacing.lg },
  helper: { color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' },
});
