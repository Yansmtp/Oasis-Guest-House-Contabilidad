import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, apiRequest } from '../../../api';
import { useSession } from '../../../auth/SessionProvider';
import { Button, Card, Notice } from '../../../components/ui';
import { colors, radii, spacing } from '../../../theme';
import type { ApiListResponse, Product } from '../../../types';

function quantity(value: number | string | undefined): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export default function InventoryScreen() {
  const { token, user, sessionNotice, handleUnauthorized, signOut } = useSession();
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchRef = useRef('');
  const firstSearchEffect = useRef(true);
  const requestSequence = useRef(0);

  const loadProducts = useCallback(async (term: string, pullToRefresh = false) => {
    if (!token) return;
    const sequence = ++requestSequence.current;
    setError(null);
    setLoading(!pullToRefresh);
    setRefreshing(pullToRefresh);
    try {
      const query = new URLSearchParams({ page: '1', limit: '100', search: term.trim() });
      const response = await apiRequest<ApiListResponse<Product>>(`/products?${query}`, { token });
      if (sequence !== requestSequence.current) return;
      setProducts(response.data.filter(product => product.isActive !== false));
    } catch (cause) {
      if (sequence !== requestSequence.current) return;
      if (cause instanceof ApiError && cause.status === 401) await handleUnauthorized();
      setError(cause instanceof Error ? cause.message : 'No se pudo cargar el inventario.');
    } finally {
      if (sequence === requestSequence.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [handleUnauthorized, token]);

  useEffect(() => {
    if (firstSearchEffect.current) {
      firstSearchEffect.current = false;
      return;
    }
    const timer = setTimeout(() => void loadProducts(search), search ? 280 : 0);
    return () => clearTimeout(timer);
  }, [loadProducts, search]);

  useFocusEffect(
    useCallback(() => {
      void loadProducts(searchRef.current);
    }, [loadProducts]),
  );

  const renderProduct = ({ item }: { item: Product }) => {
    const stock = quantity(item.stock);
    const minimum = quantity(item.minStock);
    const isLow = stock <= minimum;

    return (
      <Card>
        <View style={styles.productTop}>
          <View style={styles.productCopy}>
            <Text style={styles.productName}>{item.name}</Text>
            <Text style={styles.productCode}>{item.code}</Text>
          </View>
          <View style={[styles.stockBadge, isLow && styles.stockBadgeLow]}>
            <Text style={[styles.stockText, isLow && styles.stockTextLow]}>
              {isLow ? 'Stock bajo' : 'Disponible'}
            </Text>
          </View>
        </View>
        <View style={styles.stockRow}>
          <Text style={styles.stockLabel}>Existencia</Text>
          <Text style={styles.stockValue}>
            {stock.toLocaleString('es')} {item.unit}
          </Text>
        </View>
        {item.description ? (
          <Text numberOfLines={2} style={styles.description}>{item.description}</Text>
        ) : null}
      </Card>
    );
  };
  const canWriteInventory = ['ADMIN', 'WAREHOUSE', 'USER'].includes(user?.role.toUpperCase() || '');
  const canCreateProducts = ['ADMIN', 'WAREHOUSE', 'USER'].includes(user?.role.toUpperCase() || '');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>OASIS GUEST HOUSE</Text>
          <Text style={styles.title}>Inventario</Text>
          <Text style={styles.greeting}>{user?.name || user?.email}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => void signOut()}
          style={styles.signOut}
        >
          <Text style={styles.signOutText}>Salir</Text>
        </Pressable>
      </View>

      <View style={styles.content}>
        {canWriteInventory ? (
          <View style={styles.actions}>
            {canCreateProducts ? (
              <Button onPress={() => router.push('/product/new')} title="Crear producto" />
            ) : null}
            <Button onPress={() => router.push('/movement/new')} title="Registrar movimiento" />
          </View>
        ) : (
          <Notice message="Este perfil tiene acceso de consulta." tone="info" />
        )}
        {sessionNotice ? <Notice message={sessionNotice} tone="info" /> : null}
        <TextInput
          accessibilityLabel="Buscar productos"
          autoCapitalize="none"
          onChangeText={value => {
            searchRef.current = value;
            setSearch(value);
          }}
          placeholder="Buscar por nombre o código"
          placeholderTextColor={colors.muted}
          returnKeyType="search"
          style={styles.search}
          value={search}
        />
        {error ? (
          <View style={styles.errorBlock}>
            <Notice message={error} tone="error" />
            <Button onPress={() => void loadProducts(search)} title="Reintentar" variant="secondary" />
          </View>
        ) : null}
        {loading && !refreshing ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>Cargando productos…</Text>
          </View>
        ) : (
          <FlatList
            contentContainerStyle={products.length ? styles.list : styles.emptyList}
            data={products}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            keyExtractor={item => String(item.id)}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              !error ? (
                <Text style={styles.empty}>
                  {search ? 'No encontramos productos con esa búsqueda.' : 'No hay productos activos.'}
                </Text>
              ) : undefined
            }
            refreshControl={
              <RefreshControl
                colors={[colors.primary]}
                onRefresh={() => void loadProducts(search, true)}
                refreshing={refreshing}
                tintColor={colors.primary}
              />
            }
            renderItem={renderProduct}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: { color: colors.primary, fontSize: 10, fontWeight: '700', letterSpacing: 1.1 },
  title: { color: colors.text, fontSize: 26, fontWeight: '700', marginTop: spacing.xs },
  greeting: { color: colors.muted, fontSize: 13, marginTop: spacing.xs },
  signOut: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing.sm },
  signOutText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  content: { flex: 1, gap: spacing.md, paddingHorizontal: spacing.lg },
  actions: { gap: spacing.sm },
  search: {
    minHeight: 48,
    borderRadius: radii.control,
    borderColor: colors.border,
    borderWidth: 1,
    backgroundColor: colors.surface,
    color: colors.text,
    paddingHorizontal: spacing.md,
    fontSize: 15,
  },
  errorBlock: { gap: spacing.sm },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  loadingText: { color: colors.muted, fontSize: 14 },
  list: { paddingBottom: spacing.xl },
  emptyList: { flexGrow: 1, justifyContent: 'center', paddingBottom: spacing.xxl },
  empty: { color: colors.muted, textAlign: 'center', fontSize: 14, lineHeight: 21 },
  separator: { height: spacing.md },
  productTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.md },
  productCopy: { flex: 1, gap: spacing.xs },
  productName: { color: colors.text, fontSize: 16, fontWeight: '700' },
  productCode: { color: colors.muted, fontSize: 12 },
  stockBadge: { backgroundColor: colors.successSoft, borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 5 },
  stockBadgeLow: { backgroundColor: colors.warningSoft },
  stockText: { color: colors.success, fontSize: 11, fontWeight: '700' },
  stockTextLow: { color: colors.warning },
  stockRow: {
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
  stockLabel: { color: colors.muted, fontSize: 13 },
  stockValue: { color: colors.text, fontSize: 14, fontWeight: '700' },
  description: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: spacing.sm },
});
