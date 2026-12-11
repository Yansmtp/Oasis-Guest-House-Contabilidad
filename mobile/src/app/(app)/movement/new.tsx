import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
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
import { SelectField } from '../../../components/SelectField';
import { Button, Card, Field, Notice, SectionTitle } from '../../../components/ui';
import { colors, radii, spacing } from '../../../theme';
import type {
  AccountingAccount,
  ApiListResponse,
  CompanySettings,
  Currency,
  Movement,
  NamedEntity,
  Product,
  SelectOption,
} from '../../../types';

type MovementLine = {
  product: Product;
  quantity: number;
  unitCost: number;
};

function numericValue(value: number | string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function listOptions(items: NamedEntity[]): SelectOption[] {
  return items
    .filter(item => item.isActive !== false)
    .map(item => ({ value: String(item.id), label: item.name, detail: item.code }));
}

function productOptions(items: Product[]): SelectOption[] {
  return items.map(item => ({
    value: String(item.id),
    label: item.name,
    detail: `${item.code} · ${numericValue(item.stock).toLocaleString('es')} ${item.unit}`,
  }));
}

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'No se pudo preparar el movimiento.';
}

export default function NewMovementScreen() {
  const { token, user, handleUnauthorized } = useSession();
  const isAdmin = user?.role.toUpperCase() === 'ADMIN';
  const canWriteInventory = ['ADMIN', 'WAREHOUSE', 'USER'].includes(user?.role.toUpperCase() || '');
  const [type, setType] = useState<Movement['type']>('ENTRADA');
  const [clients, setClients] = useState<NamedEntity[]>([]);
  const [costCenters, setCostCenters] = useState<NamedEntity[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [accounts, setAccounts] = useState<AccountingAccount[]>([]);
  const [currencyCode, setCurrencyCode] = useState('USD');
  const [requiresCounterpart, setRequiresCounterpart] = useState(false);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [productSearchLoading, setProductSearchLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [optionsAttempt, setOptionsAttempt] = useState(0);
  const [productSearchError, setProductSearchError] = useState<string | null>(null);
  const [documentNumber, setDocumentNumber] = useState('');
  const [description, setDescription] = useState('');
  const [entityId, setEntityId] = useState('');
  const [counterpartAccountId, setCounterpartAccountId] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitCost, setUnitCost] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [lines, setLines] = useState<MovementLine[]>([]);
  const [saving, setSaving] = useState(false);
  const productSearchSequence = useRef(0);

  const loadOptions = useCallback(async () => {
    if (!token) throw new ApiError('Inicia sesión para cargar las opciones del movimiento.', 401);
    if (!canWriteInventory) throw new ApiError('Este perfil solo tiene acceso de consulta.');

    const [clientResponse, centerResponse, productResponse, currencyResponse] = await Promise.all([
      apiRequest<ApiListResponse<NamedEntity>>('/clients?page=1&limit=100&activeOnly=true', { token }),
      apiRequest<ApiListResponse<NamedEntity>>('/cost-centers?page=1&limit=100&activeOnly=true', { token }),
      apiRequest<ApiListResponse<Product>>('/products?page=1&limit=100&search=', { token }),
      apiRequest<{ data: Currency[] }>('/currencies', { token }),
    ]);

    const activeCurrencies = currencyResponse.data.filter(
      currency => currency.code.toUpperCase() !== 'EUR',
    );
    if (!activeCurrencies.length) {
      throw new ApiError('No hay monedas activas disponibles para registrar movimientos.');
    }

    let requiresCounterpartForMovement = false;
    let activeAccounts: AccountingAccount[] = [];
    if (isAdmin) {
      const company = await apiRequest<CompanySettings>('/company', { token });
      requiresCounterpartForMovement = Boolean(company.accountingCutoverAt);
      if (requiresCounterpartForMovement) {
        const accountResponse = await apiRequest<{ data: AccountingAccount[] }>(
          '/accounting/accounts',
          { token },
        );
        activeAccounts = accountResponse.data.filter(account => account.isActive);
      }
    }

    return {
      clients: clientResponse.data.filter(item => item.isActive !== false),
      costCenters: centerResponse.data.filter(item => item.isActive !== false),
      products: productResponse.data.filter(item => item.isActive !== false),
      currencies: activeCurrencies,
      accounts: activeAccounts,
      requiresCounterpart: requiresCounterpartForMovement,
    };
  }, [canWriteInventory, isAdmin, token]);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const options = await loadOptions();
        if (!active) return;
        setClients(options.clients);
        setCostCenters(options.costCenters);
        setProducts(options.products);
        setCurrencies(options.currencies);
        setAccounts(options.accounts);
        setRequiresCounterpart(options.requiresCounterpart);
        setCurrencyCode(
          options.currencies.find(currency => currency.isDefault)?.code
            || options.currencies.find(currency => currency.code === 'USD')?.code
            || options.currencies[0].code,
        );
      } catch (cause) {
        if (!active) return;
        if (cause instanceof ApiError && cause.status === 401) await handleUnauthorized();
        setOptionsError(messageFrom(cause));
      } finally {
        if (active) setOptionsLoading(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [handleUnauthorized, loadOptions, optionsAttempt]);

  const searchProducts = useCallback(async (query: string) => {
    if (!token) return;
    const sequence = ++productSearchSequence.current;
    setProductSearchLoading(true);
    setProductSearchError(null);
    try {
      const params = new URLSearchParams({ page: '1', limit: '100', search: query.trim() });
      const response = await apiRequest<ApiListResponse<Product>>(`/products?${params}`, { token });
      if (sequence !== productSearchSequence.current) return;
      setProducts(response.data.filter(product => product.isActive !== false));
    } catch (cause) {
      if (sequence !== productSearchSequence.current) return;
      if (cause instanceof ApiError && cause.status === 401) await handleUnauthorized();
      setProductSearchError(messageFrom(cause));
      setProducts([]);
    } finally {
      if (sequence === productSearchSequence.current) setProductSearchLoading(false);
    }
  }, [handleUnauthorized, token]);

  const allowedAccounts = useMemo(
    () => accounts.filter(account => type === 'SALIDA'
      ? account.type === 'EXPENSE'
      : account.type !== 'EXPENSE'),
    [accounts, type],
  );
  const selectedProduct = products.find(product => String(product.id) === selectedProductId);
  const entityOptions = useMemo(
    () => listOptions(type === 'ENTRADA' ? clients : costCenters),
    [clients, costCenters, type],
  );
  const productSelectOptions = useMemo(() => productOptions(products), [products]);
  const accountOptions = useMemo(
    () => allowedAccounts.map(account => ({
      value: String(account.id),
      label: `${account.code} · ${account.name}`,
      detail: account.type === 'EXPENSE' ? 'Gasto' : 'Contrapartida',
    })),
    [allowedAccounts],
  );
  const currencyName = currencies.find(currency => currency.code === currencyCode)?.name || currencyCode;

  const chooseType = (nextType: Movement['type']) => {
    setType(nextType);
    setEntityId('');
    setCounterpartAccountId('');
    setSelectedProductId('');
    setUnitCost('');
    setLines([]);
    setAdminPassword('');
  };

  const chooseProduct = (value: string) => {
    setSelectedProductId(value);
    const product = products.find(item => String(item.id) === value);
    setUnitCost(product ? String(numericValue(product.unitCost)) : '');
    setProductSearchError(null);
  };

  const addLine = () => {
    setError(null);
    if (!selectedProduct) {
      setError('Selecciona un producto.');
      return;
    }
    const requestedQuantity = Number(quantity);
    if (!Number.isFinite(requestedQuantity) || requestedQuantity < 0.01) {
      setError('La cantidad debe ser mayor que cero.');
      return;
    }
    const cost = Number(unitCost);
    if (type === 'ENTRADA' && (!Number.isFinite(cost) || cost <= 0)) {
      setError('El costo unitario debe ser mayor que cero.');
      return;
    }
    if (type === 'SALIDA' && requestedQuantity > numericValue(selectedProduct.stock)) {
      setError(
        `Stock insuficiente para ${selectedProduct.name}. Disponible: ${numericValue(selectedProduct.stock)} ${selectedProduct.unit}.`,
      );
      return;
    }
    if (lines.some(line => line.product.id === selectedProduct.id)) {
      setError('Ese producto ya está en el movimiento. Quita la línea para cambiar su cantidad.');
      return;
    }

    setLines(current => [
      ...current,
      {
        product: selectedProduct,
        quantity: requestedQuantity,
        unitCost: type === 'SALIDA' ? numericValue(selectedProduct.unitCost) : cost,
      },
    ]);
    setSelectedProductId('');
    setQuantity('1');
    setUnitCost('');
  };

  const saveMovement = async () => {
    if (!token) return;
    if (optionsLoading || optionsError) return;
    setError(null);
    if (!entityId) {
      setError(type === 'ENTRADA' ? 'Selecciona el proveedor.' : 'Selecciona el centro de costo.');
      return;
    }
    if (!lines.length) {
      setError('Agrega al menos un producto al movimiento.');
      return;
    }
    if (requiresCounterpart && !counterpartAccountId) {
      setError('Selecciona la cuenta contable de contrapartida.');
      return;
    }
    if (
      type === 'SALIDA'
      && lines.some(line => line.quantity > numericValue(line.product.stock))
    ) {
      setError('La cantidad de salida no puede superar el stock disponible.');
      return;
    }

    const payload = {
      type,
      ...(documentNumber.trim() ? { documentNumber: documentNumber.trim() } : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(type === 'ENTRADA' ? { clientId: Number(entityId), currencyCode } : { costCenterId: Number(entityId) }),
      ...(requiresCounterpart ? { counterpartAccountId: Number(counterpartAccountId) } : {}),
      ...(isAdmin && type === 'SALIDA' && adminPassword.trim()
        ? { adminPassword: adminPassword.trim() }
        : {}),
      details: lines.map(line => ({
        productId: line.product.id,
        quantity: line.quantity,
        unitCost: line.unitCost,
      })),
    };

    setSaving(true);
    try {
      await apiRequest<unknown>('/movements', { method: 'POST', token, body: payload });
      Alert.alert(
        'Movimiento registrado',
        isAdmin
          ? 'El movimiento fue registrado y aprobado.'
          : 'La solicitud se envió para aprobación. El inventario cambiará cuando se apruebe.',
        [{ text: 'Ver movimientos', onPress: () => router.replace('/movements') }],
      );
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) await handleUnauthorized();
      setError(messageFrom(cause));
    } finally {
      setSaving(false);
    }
  };

  if (!canWriteInventory) {
    return (
      <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safeArea}>
        <View style={styles.accessNotice}>
          <Notice message="Este perfil solo tiene acceso de consulta y no puede registrar movimientos." tone="info" />
          <Button onPress={() => router.back()} title="Volver" variant="secondary" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboard}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Text style={styles.backText}>Cancelar</Text>
          </Pressable>
          <Text style={styles.headerTitle}>Nuevo movimiento</Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.typeRow}>
            {(['ENTRADA', 'SALIDA'] as const).map(item => (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected: type === item }}
                key={item}
                onPress={() => chooseType(item)}
                style={[styles.typeButton, type === item && styles.typeButtonActive]}
              >
                <Text style={[styles.typeText, type === item && styles.typeTextActive]}>
                  {item === 'ENTRADA' ? 'Entrada' : 'Salida'}
                </Text>
              </Pressable>
            ))}
          </View>
          {!isAdmin ? (
            <Notice
              message="Este movimiento quedará pendiente hasta que un administrador lo apruebe."
              tone="info"
            />
          ) : null}
          {optionsError ? (
            <View style={styles.errorBlock}>
              <Notice message={optionsError} tone="error" />
              <Button
                onPress={() => {
                  setOptionsError(null);
                  setOptionsLoading(true);
                  setOptionsAttempt(current => current + 1);
                }}
                title="Reintentar carga"
                variant="secondary"
              />
            </View>
          ) : null}
          {error ? <Notice message={error} tone="error" /> : null}
          {optionsLoading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={colors.primary} />
              <Text style={styles.loadingText}>Cargando opciones…</Text>
            </View>
          ) : (
            <>
              {entityOptions.length ? (
                <SelectField
                  label={type === 'ENTRADA' ? 'Proveedor' : 'Centro de costo'}
                  onChange={setEntityId}
                  options={entityOptions}
                  placeholder={type === 'ENTRADA' ? 'Selecciona un proveedor' : 'Selecciona un centro'}
                  value={entityId}
                />
              ) : (
                <Notice
                  message={type === 'ENTRADA'
                    ? 'No hay proveedores activos para seleccionar.'
                    : 'No hay centros de costo activos para seleccionar.'}
                  tone="error"
                />
              )}
              {requiresCounterpart ? (
                allowedAccounts.length ? (
                  <SelectField
                    label={type === 'SALIDA' ? 'Cuenta de gasto' : 'Cuenta de contrapartida'}
                    onChange={setCounterpartAccountId}
                    options={accountOptions}
                    placeholder="Selecciona una cuenta"
                    value={counterpartAccountId}
                  />
                ) : (
                  <Notice
                    message={type === 'SALIDA'
                      ? 'No hay cuentas de gasto activas para usar como contrapartida.'
                      : 'No hay cuentas contables activas para usar como contrapartida.'}
                    tone="error"
                  />
                )
              ) : null}
              <Field
                label="Número de documento (opcional)"
                onChangeText={setDocumentNumber}
                placeholder="Ej. FACT-001"
                value={documentNumber}
              />
              <Field
                label="Descripción (opcional)"
                multiline
                onChangeText={setDescription}
                placeholder="Añade un detalle del movimiento"
                value={description}
              />

              <View style={styles.section}>
                <SectionTitle
                  detail={type === 'ENTRADA'
                    ? `Costo unitario en la moneda predeterminada: ${currencyName}.`
                    : 'Las salidas se valoran al costo actual registrado en el inventario.'}
                  title="Productos"
                />
                <SelectField
                  label="Producto"
                  onChange={chooseProduct}
                  onSearch={searchProducts}
                  options={productSelectOptions}
                  placeholder="Busca un producto"
                  searchLoading={productSearchLoading}
                  value={selectedProductId}
                />
                {productSearchError ? <Notice message={productSearchError} tone="error" /> : null}
                <View style={styles.inputRow}>
                  <View style={styles.quantityField}>
                    <Field
                      keyboardType="decimal-pad"
                      label="Cantidad"
                      onChangeText={setQuantity}
                      placeholder="1"
                      value={quantity}
                    />
                  </View>
                  {type === 'ENTRADA' ? (
                    <View style={styles.costField}>
                      <Field
                        keyboardType="decimal-pad"
                        label={`Costo unitario (${currencyCode})`}
                        onChangeText={setUnitCost}
                        placeholder="0.00"
                        value={unitCost}
                      />
                    </View>
                  ) : null}
                </View>
                <Button
                  disabled={!selectedProduct}
                  onPress={addLine}
                  title="Agregar producto"
                  variant="secondary"
                />
              </View>

              {lines.map(line => (
                <Card key={line.product.id}>
                  <View style={styles.lineTop}>
                    <View style={styles.lineCopy}>
                      <Text style={styles.lineName}>{line.product.name}</Text>
                      <Text style={styles.lineMeta}>
                        {line.quantity.toLocaleString('es')} {line.product.unit}
                        {type === 'ENTRADA' ? ` · ${line.unitCost.toLocaleString('es')} ${currencyCode}` : ''}
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Quitar ${line.product.name}`}
                      onPress={() => setLines(current => current.filter(item => item.product.id !== line.product.id))}
                      style={styles.removeButton}
                    >
                      <Text style={styles.removeText}>Quitar</Text>
                    </Pressable>
                  </View>
                </Card>
              ))}

              {isAdmin && type === 'SALIDA' ? (
                <Field
                  autoCapitalize="none"
                  label="Contraseña de administrador (solo si la solicita el servidor)"
                  onChangeText={setAdminPassword}
                  placeholder="Opcional"
                  secureTextEntry
                  value={adminPassword}
                />
              ) : null}

              <Button
                disabled={
                  optionsLoading
                  || !!optionsError
                  || !entityId
                  || !lines.length
                  || (requiresCounterpart && (!counterpartAccountId || !allowedAccounts.length))
                }
                loading={saving}
                onPress={() => void saveMovement()}
                title="Guardar movimiento"
              />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  keyboard: { flex: 1 },
  header: {
    minHeight: 56,
    backgroundColor: colors.surface,
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  backButton: { minWidth: 72, minHeight: 44, justifyContent: 'center' },
  backText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  headerTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  headerSpacer: { minWidth: 72 },
  content: { gap: spacing.lg, padding: spacing.lg, paddingBottom: spacing.xxl },
  typeRow: {
    flexDirection: 'row',
    padding: 4,
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.control,
  },
  typeButton: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  typeButtonActive: { backgroundColor: colors.primary },
  typeText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  typeTextActive: { color: colors.white },
  section: { gap: spacing.md },
  inputRow: { flexDirection: 'row', gap: spacing.md },
  quantityField: { flex: 1 },
  costField: { flex: 1.4 },
  lineTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  lineCopy: { flex: 1, gap: spacing.xs },
  lineName: { color: colors.text, fontSize: 14, fontWeight: '700' },
  lineMeta: { color: colors.muted, fontSize: 12 },
  removeButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm },
  removeText: { color: colors.danger, fontSize: 13, fontWeight: '600' },
  loading: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  loadingText: { color: colors.muted, fontSize: 14 },
  accessNotice: { flex: 1, justifyContent: 'center', gap: spacing.lg, padding: spacing.xl },
  errorBlock: { gap: spacing.sm },
});
