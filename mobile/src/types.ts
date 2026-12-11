export type NumericValue = number | string;

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

export interface Product {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  unit: string;
  stock: NumericValue;
  unitCost: NumericValue;
  minStock?: NumericValue;
  isActive: boolean;
}

export interface ApiListResponse<T> {
  data: T[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface MovementDetail {
  id: number;
  productId: number;
  quantity: NumericValue;
  unitCost: NumericValue;
  totalCost: NumericValue;
  product?: Pick<Product, 'id' | 'code' | 'name' | 'unit'>;
}

export interface Movement {
  id: number;
  type: 'ENTRADA' | 'SALIDA';
  status: 'PENDING' | 'POSTED' | 'REVERSED' | 'REJECTED';
  date: string;
  documentNumber?: string | null;
  description?: string | null;
  currencyCode?: string | null;
  client?: { id: number; name: string } | null;
  costCenter?: { id: number; name: string } | null;
  details: MovementDetail[];
}

export interface NamedEntity {
  id: number;
  code: string;
  name: string;
  isActive: boolean;
}

export interface Currency {
  code: string;
  name: string;
  isDefault: boolean;
}

export interface AccountingAccount {
  id: number;
  code: string;
  name: string;
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
  isActive: boolean;
}

export interface CompanySettings {
  accountingCutoverAt?: string | null;
}

export interface SelectOption {
  value: string;
  label: string;
  detail?: string;
}
