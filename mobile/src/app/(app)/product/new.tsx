import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, apiRequest } from '../../../api';
import { useSession } from '../../../auth/SessionProvider';
import { Button, Field, Notice } from '../../../components/ui';
import { colors, spacing } from '../../../theme';
import type { Product } from '../../../types';

function parseNonNegative(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : Number.NaN;
}

export default function NewProductScreen() {
  const { token, user, handleUnauthorized } = useSession();
  const canCreateProducts = ['ADMIN', 'WAREHOUSE', 'USER'].includes(user?.role.toUpperCase() || '');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState('');
  const [unitCost, setUnitCost] = useState('0');
  const [minStock, setMinStock] = useState('0');
  const [maxStock, setMaxStock] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = useCallback(async () => {
    if (!token) return;
    if (!canCreateProducts) {
      setError('Este perfil no puede crear productos.');
      return;
    }

    const parsedUnitCost = parseNonNegative(unitCost);
    const parsedMinStock = parseNonNegative(minStock);
    const parsedMaxStock = maxStock.trim() ? parseNonNegative(maxStock) : undefined;
    if (!name.trim() || !unit.trim()) {
      setError('El nombre y la unidad de medida son obligatorios.');
      return;
    }
    if (
      Number.isNaN(parsedUnitCost)
      || Number.isNaN(parsedMinStock)
      || (parsedMaxStock !== undefined && Number.isNaN(parsedMaxStock))
    ) {
      setError('Los valores numéricos deben ser mayores o iguales a cero.');
      return;
    }
    if (parsedMaxStock !== undefined && parsedMaxStock < parsedMinStock) {
      setError('El stock máximo debe ser mayor o igual al stock mínimo.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await apiRequest<Product>('/products', {
        method: 'POST',
        token,
        body: {
          ...(code.trim() ? { code: code.trim().toUpperCase() } : {}),
          name: name.trim(),
          ...(description.trim() ? { description: description.trim() } : {}),
          unit: unit.trim(),
          unitCost: parsedUnitCost,
          minStock: parsedMinStock,
          ...(parsedMaxStock !== undefined ? { maxStock: parsedMaxStock } : {}),
          isActive: true,
        },
      });
      Alert.alert('Producto creado', 'El producto quedó disponible en el inventario.', [
        { text: 'Aceptar', onPress: () => router.back() },
      ]);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) await handleUnauthorized();
      setError(cause instanceof Error ? cause.message : 'No se pudo crear el producto.');
    } finally {
      setSaving(false);
    }
  }, [
    code,
    description,
    handleUnauthorized,
    canCreateProducts,
    maxStock,
    minStock,
    name,
    token,
    unit,
    unitCost,
  ]);

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.closeButton}
        >
          <Text style={styles.closeText}>Cerrar</Text>
        </Pressable>
        <Text style={styles.title}>Nuevo producto</Text>
        <View style={styles.headerSpacer} />
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {!canCreateProducts ? (
            <Notice message="Este perfil no puede crear productos." tone="error" />
          ) : null}
          {error ? <Notice message={error} tone="error" /> : null}
          <Field
            autoCapitalize="characters"
            label="Código (opcional)"
            onChangeText={setCode}
            placeholder="Se genera automáticamente"
            value={code}
          />
          <Field label="Nombre" onChangeText={setName} placeholder="Nombre del producto" value={name} />
          <Field
            label="Descripción (opcional)"
            multiline
            onChangeText={setDescription}
            placeholder="Detalles del producto"
            value={description}
          />
          <Field label="Unidad de medida" onChangeText={setUnit} placeholder="Ej. unidad, caja, litro" value={unit} />
          <Field
            keyboardType="decimal-pad"
            label="Costo unitario"
            onChangeText={setUnitCost}
            placeholder="0"
            value={unitCost}
          />
          <Field
            keyboardType="decimal-pad"
            label="Stock mínimo"
            onChangeText={setMinStock}
            placeholder="0"
            value={minStock}
          />
          <Field
            keyboardType="decimal-pad"
            label="Stock máximo (opcional)"
            onChangeText={setMaxStock}
            placeholder="Sin límite"
            value={maxStock}
          />
          <Button
            disabled={!canCreateProducts || !name.trim() || !unit.trim()}
            loading={saving}
            onPress={() => void save()}
            title="Crear producto"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: {
    minHeight: 64,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  closeButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  closeText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  title: { color: colors.text, fontSize: 18, fontWeight: '700' },
  headerSpacer: { width: 64 },
  keyboard: { flex: 1 },
  content: { gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.xxl },
});
