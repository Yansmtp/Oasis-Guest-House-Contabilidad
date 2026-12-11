import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, radii, spacing } from '../theme';
import type { SelectOption } from '../types';

type SelectFieldProps = {
  label: string;
  value: string;
  placeholder: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  onSearch?: (query: string) => void;
  searchLoading?: boolean;
  disabled?: boolean;
  error?: string;
};

export function SelectField({
  label,
  value,
  placeholder,
  options,
  onChange,
  onSearch,
  searchLoading = false,
  disabled = false,
  error,
}: SelectFieldProps) {
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState('');
  const selected = options.find(option => option.value === value);
  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return options;
    return options.filter(option =>
      `${option.label} ${option.detail || ''}`.toLocaleLowerCase().includes(normalized),
    );
  }, [options, query]);

  useEffect(() => {
    if (!visible || !onSearch) return;
    const timer = setTimeout(() => onSearch(query), 250);
    return () => clearTimeout(timer);
  }, [onSearch, query, visible]);

  const close = () => {
    setVisible(false);
    setQuery('');
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label || placeholder}`}
        disabled={disabled}
        onPress={() => setVisible(true)}
        style={[styles.trigger, disabled && styles.disabled]}
      >
        <Text style={[styles.triggerText, !selected && styles.placeholder]}>
          {selected?.label || placeholder}
        </Text>
        <Text style={styles.chevron}>⌄</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Modal animationType="slide" onRequestClose={close} visible={visible}>
        <SafeAreaView style={styles.modal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{label}</Text>
            <Pressable accessibilityRole="button" onPress={close} style={styles.closeButton}>
              <Text style={styles.closeText}>Cerrar</Text>
            </Pressable>
          </View>
          <TextInput
            accessibilityLabel={`Buscar ${label.toLocaleLowerCase()}`}
            autoCapitalize="none"
            onChangeText={setQuery}
            placeholder="Buscar..."
            placeholderTextColor={colors.muted}
            style={styles.search}
            value={query}
          />
          {searchLoading ? (
            <ActivityIndicator color={colors.primary} style={styles.searchLoading} />
          ) : null}
          <FlatList
            data={filteredOptions}
            keyExtractor={item => item.value}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              searchLoading
                ? undefined
                : <Text style={styles.empty}>No hay opciones que coincidan.</Text>
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onChange(item.value);
                  close();
                }}
                style={styles.option}
              >
                <View style={styles.optionCopy}>
                  <Text style={styles.optionLabel}>{item.label}</Text>
                  {item.detail ? <Text style={styles.optionDetail}>{item.detail}</Text> : null}
                </View>
                {item.value === value ? <Text style={styles.selectedMark}>Seleccionado</Text> : null}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.sm },
  label: { color: colors.text, fontSize: 13, fontWeight: '600' },
  trigger: {
    minHeight: 48,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  triggerText: { flex: 1, color: colors.text, fontSize: 15 },
  placeholder: { color: colors.muted },
  chevron: { color: colors.muted, fontSize: 20, marginLeft: spacing.sm },
  disabled: { opacity: 0.55 },
  error: { color: colors.danger, fontSize: 12 },
  modal: { flex: 1, backgroundColor: colors.background, paddingHorizontal: spacing.lg },
  modalHeader: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
  closeButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm },
  closeText: { color: colors.primary, fontWeight: '600' },
  search: {
    minHeight: 48,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.md,
    color: colors.text,
    marginBottom: spacing.md,
  },
  searchLoading: { marginBottom: spacing.md },
  option: {
    minHeight: 56,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  optionCopy: { flex: 1, gap: spacing.xs },
  optionLabel: { color: colors.text, fontSize: 15, fontWeight: '600' },
  optionDetail: { color: colors.muted, fontSize: 12 },
  selectedMark: { color: colors.primary, fontSize: 12, fontWeight: '600' },
  empty: { color: colors.muted, textAlign: 'center', paddingVertical: spacing.xxl },
});
