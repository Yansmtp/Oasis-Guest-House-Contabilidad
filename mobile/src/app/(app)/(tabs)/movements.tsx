import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, apiRequest } from '../../../api';
import { useSession } from '../../../auth/SessionProvider';
import { Button, Card, Notice } from '../../../components/ui';
import { colors, radii, spacing } from '../../../theme';
import type { ApiListResponse, Movement } from '../../../types';

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('es');
}

function statusLabel(status: Movement['status']): string {
  return {
    PENDING: 'Pendiente',
    POSTED: 'Aprobado',
    REVERSED: 'Revertido',
    REJECTED: 'Rechazado',
  }[status];
}

export default function MovementsScreen() {
  const { token, user, sessionNotice, handleUnauthorized } = useSession();
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canWriteInventory = ['ADMIN', 'WAREHOUSE', 'USER'].includes(user?.role.toUpperCase() || '');

  const loadMovements = useCallback(async (pullToRefresh = false) => {
    if (!token) return;
    setError(null);
    setLoading(!pullToRefresh);
    setRefreshing(pullToRefresh);
    try {
      const response = await apiRequest<ApiListResponse<Movement>>(
        '/movements?page=1&limit=50',
        { token },
      );
      setMovements(response.data);
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) await handleUnauthorized();
      setError(cause instanceof Error ? cause.message : 'No se pudieron cargar los movimientos.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [handleUnauthorized, token]);

  useFocusEffect(
    useCallback(() => {
      void loadMovements();
    }, [loadMovements]),
  );

  const renderMovement = ({ item }: { item: Movement }) => {
    const entity = item.client?.name || item.costCenter?.name || 'Sin entidad asociada';
    const detailCount = item.details?.length || 0;
    const statusTone = item.status === 'POSTED'
      ? styles.statusPosted
      : item.status === 'PENDING'
        ? styles.statusPending
        : styles.statusOther;

    return (
      <Card>
        <View style={styles.cardTop}>
          <View style={styles.cardCopy}>
            <Text style={styles.movementType}>
              {item.type === 'ENTRADA' ? 'Entrada' : 'Salida'}
            </Text>
            <Text style={styles.document}>{item.documentNumber || `Movimiento #${item.id}`}</Text>
          </View>
          <View style={[styles.statusBadge, statusTone]}>
            <Text style={styles.statusText}>{statusLabel(item.status)}</Text>
          </View>
        </View>
        <View style={styles.metadata}>
          <Text style={styles.metadataText}>{formatDate(item.date)}</Text>
          <Text style={styles.metadataText}>{entity}</Text>
          <Text style={styles.metadataText}>
            {detailCount} {detailCount === 1 ? 'producto' : 'productos'}
          </Text>
        </View>
        {item.description ? (
          <Text numberOfLines={2} style={styles.description}>{item.description}</Text>
        ) : null}
      </Card>
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>OASIS GUEST HOUSE</Text>
          <Text style={styles.title}>Movimientos</Text>
        </View>
        {canWriteInventory ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/movement/new')}
            style={styles.headerAction}
          >
            <Text style={styles.headerActionText}>Nuevo</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.content}>
        {sessionNotice ? <Notice message={sessionNotice} tone="info" /> : null}
        {canWriteInventory ? (
          <Button onPress={() => router.push('/movement/new')} title="Registrar movimiento" />
        ) : (
          <Notice message="Este perfil tiene acceso de consulta." tone="info" />
        )}
        {error ? (
          <View style={styles.errorBlock}>
            <Notice message={error} tone="error" />
            <Button onPress={() => void loadMovements()} title="Reintentar" variant="secondary" />
          </View>
        ) : null}
        {loading && !refreshing ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.loadingText}>Cargando movimientos…</Text>
          </View>
        ) : (
          <FlatList
            contentContainerStyle={movements.length ? styles.list : styles.emptyList}
            data={movements}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            keyExtractor={item => String(item.id)}
            ListEmptyComponent={
              !error ? <Text style={styles.empty}>Todavía no hay movimientos registrados.</Text> : undefined
            }
            refreshControl={
              <RefreshControl
                colors={[colors.primary]}
                onRefresh={() => void loadMovements(true)}
                refreshing={refreshing}
                tintColor={colors.primary}
              />
            }
            renderItem={renderMovement}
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
  headerAction: {
    minHeight: 44,
    minWidth: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.control,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
  },
  headerActionText: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  content: { flex: 1, gap: spacing.md, paddingHorizontal: spacing.lg },
  errorBlock: { gap: spacing.sm },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  loadingText: { color: colors.muted, fontSize: 14 },
  list: { paddingBottom: spacing.xl },
  emptyList: { flexGrow: 1, justifyContent: 'center', paddingBottom: spacing.xxl },
  empty: { color: colors.muted, textAlign: 'center', fontSize: 14, lineHeight: 21 },
  separator: { height: spacing.md },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.md },
  cardCopy: { flex: 1, gap: spacing.xs },
  movementType: { color: colors.text, fontSize: 16, fontWeight: '700' },
  document: { color: colors.muted, fontSize: 12 },
  statusBadge: { borderRadius: radii.pill, paddingHorizontal: 10, paddingVertical: 5 },
  statusPosted: { backgroundColor: colors.successSoft },
  statusPending: { backgroundColor: colors.warningSoft },
  statusOther: { backgroundColor: colors.dangerSoft },
  statusText: { color: colors.text, fontSize: 11, fontWeight: '700' },
  metadata: { gap: spacing.xs, marginTop: spacing.md },
  metadataText: { color: colors.muted, fontSize: 12 },
  description: { color: colors.text, fontSize: 13, lineHeight: 19, marginTop: spacing.md },
});
