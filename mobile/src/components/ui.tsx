import type { KeyboardTypeOptions, TextInputProps } from 'react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radii, spacing } from '../theme';

type ButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
};

export function Button({
  title,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
}: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        styles[`button_${variant}`],
        pressed && !disabled && styles.buttonPressed,
        (disabled || loading) && styles.buttonDisabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.white : colors.primary} />
      ) : (
        <Text style={[styles.buttonText, variant === 'secondary' && styles.buttonTextSecondary]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  multiline?: boolean;
  editable?: boolean;
};

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType = 'default',
  secureTextEntry = false,
  autoCapitalize = 'sentences',
  multiline = false,
  editable = true,
}: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={autoCapitalize}
        editable={editable}
        keyboardType={keyboardType}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        secureTextEntry={secureTextEntry}
        style={[styles.input, multiline && styles.multilineInput, !editable && styles.inputDisabled]}
        value={value}
      />
    </View>
  );
}

type NoticeProps = {
  message: string;
  tone?: 'error' | 'info' | 'success';
};

export function Notice({ message, tone = 'info' }: NoticeProps) {
  return (
    <View style={[styles.notice, styles[`notice_${tone}`]]} accessibilityRole="alert">
      <Text style={[styles.noticeText, styles[`noticeText_${tone}`]]}>{message}</Text>
    </View>
  );
}

export function Card({ children }: { children: React.ReactNode }) {
  return <View style={styles.card}>{children}</View>;
}

export function SectionTitle({ title, detail }: { title: string; detail?: string }) {
  return (
    <View style={styles.sectionTitle}>
      <Text style={styles.sectionHeading}>{title}</Text>
      {detail ? <Text style={styles.sectionDetail}>{detail}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: radii.control,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button_primary: { backgroundColor: colors.primary },
  button_secondary: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 },
  button_danger: { backgroundColor: colors.danger },
  buttonPressed: { opacity: 0.86 },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { color: colors.white, fontSize: 15, fontWeight: '700' },
  buttonTextSecondary: { color: colors.text },
  field: { gap: spacing.sm },
  fieldLabel: { color: colors.text, fontSize: 13, fontWeight: '600' },
  input: {
    minHeight: 48,
    borderRadius: radii.control,
    borderColor: colors.border,
    borderWidth: 1,
    backgroundColor: colors.surface,
    color: colors.text,
    paddingHorizontal: spacing.md,
    fontSize: 15,
  },
  multilineInput: { minHeight: 88, textAlignVertical: 'top', paddingTop: spacing.md },
  inputDisabled: { backgroundColor: colors.background },
  notice: { borderRadius: radii.control, padding: spacing.md },
  notice_error: { backgroundColor: colors.dangerSoft },
  notice_info: { backgroundColor: colors.primarySoft },
  notice_success: { backgroundColor: colors.successSoft },
  noticeText: { fontSize: 14, lineHeight: 20 },
  noticeText_error: { color: colors.danger },
  noticeText_info: { color: colors.primary },
  noticeText_success: { color: colors.success },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.lg,
  },
  sectionTitle: { gap: spacing.xs, marginBottom: spacing.md },
  sectionHeading: { color: colors.text, fontSize: 18, fontWeight: '700' },
  sectionDetail: { color: colors.muted, fontSize: 13, lineHeight: 18 },
});
