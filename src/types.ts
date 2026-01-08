// ============================================================================
// Core Types
// ============================================================================

export interface MonarchMoneyConfig {
  sessionFile?: string;
  timeout?: number;
}

export interface Session {
  token: string;
}

// ============================================================================
// Account Types
// ============================================================================

export interface Institution {
  id: string;
  name: string;
  logo?: string;
  primaryColor?: string;
  url?: string;
}

export interface Credential {
  id: string;
  institution: Institution;
  updateRequired: boolean;
  disconnectedFromDataProvider: boolean;
  dataProvider: string;
}

export interface Account {
  id: string;
  displayName: string;
  syncDisabled: boolean;
  deactivatedAt?: string;
  isHidden: boolean;
  isAsset: boolean;
  mask?: string;
  createdAt: string;
  updatedAt: string;
  displayLastUpdatedAt: string;
  currentBalance: number;
  displayBalance: number;
  includeInNetWorth: boolean;
  hideFromList: boolean;
  hideTransactionsFromReports: boolean;
  includeBalanceInNetWorth: boolean;
  includeInGoalBalance: boolean;
  dataProvider?: string;
  dataProviderAccountId?: string;
  isManual: boolean;
  transactionsCount: number;
  holdingsCount: number;
  manualInvestmentsTrackingMethod?: string;
  order: number;
  icon?: string;
  logoUrl?: string;
  type: AccountType;
  subtype: AccountSubtype;
  credential?: Credential;
  institution?: Institution;
}

export interface AccountType {
  name: string;
  display: string;
  group: string;
}

export interface AccountSubtype {
  name: string;
  display: string;
}

export interface AccountTypeOption {
  type: AccountType;
  subtypes: AccountSubtype[];
}

export interface AccountBalance {
  date: string;
  signedBalance: number;
}

export interface AccountSnapshot {
  date: string;
  signedBalance: number;
}

export interface AggregateSnapshot {
  date: string;
  balance: number;
}

// ============================================================================
// Transaction Types
// ============================================================================

export interface Category {
  id: string;
  name: string;
  icon?: string;
  order: number;
  group?: CategoryGroup;
}

export interface CategoryGroup {
  id: string;
  name: string;
  type: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  order: number;
}

export interface Merchant {
  id: string;
  name: string;
  logoUrl?: string;
  transactionsCount: number;
  recurringTransactionStream?: RecurringTransactionStream;
}

export interface RecurringTransactionStream {
  id: string;
  frequency: string;
  isActive: boolean;
}

export interface Transaction {
  id: string;
  amount: number;
  pending: boolean;
  date: string;
  hideFromReports: boolean;
  plaidName?: string;
  notes?: string;
  isRecurring: boolean;
  reviewStatus: string;
  needsReview: boolean;
  dataProviderDescription?: string;
  attachments: Attachment[];
  isSplitTransaction: boolean;
  createdAt: string;
  updatedAt: string;
  originalDate?: string;
  category: Category;
  merchant: Merchant;
  goal?: Goal;
  account: Account;
  tags: Tag[];
  splitTransactions?: SplitTransaction[];
}

export interface SplitTransaction {
  id: string;
  amount: number;
  merchant: Merchant;
  category: Category;
  notes?: string;
  goal?: Goal;
}

export interface Attachment {
  id: string;
  filename: string;
  originalAssetUrl: string;
  publicId: string;
  sizeBytes: number;
}

export interface TransactionFilters {
  search?: string;
  categories?: string[];
  accounts?: string[];
  tags?: string[];
  startDate?: string;
  endDate?: string;
  hasAttachments?: boolean;
  hasNotes?: boolean;
  hideFromReports?: boolean;
  isRecurring?: boolean;
  needsReview?: boolean;
  importedFromMint?: boolean;
}

export interface TransactionsSummary {
  totalCount: number;
  totalAmount: number;
}

// ============================================================================
// Budget Types
// ============================================================================

export interface Budget {
  id: string;
  startDate: string;
  endDate: string;
  budgetCategories: BudgetCategory[];
  budgetCategoryGroups: BudgetCategoryGroup[];
}

export interface BudgetCategory {
  id: string;
  budgetAmount?: number;
  currentAmount: number;
  category: Category;
}

export interface BudgetCategoryGroup {
  id: string;
  budgetAmount?: number;
  currentAmount: number;
  categoryGroup: CategoryGroup;
}

// ============================================================================
// Cashflow Types
// ============================================================================

export interface CashflowSummary {
  sumIncome: number;
  sumExpense: number;
  savings: number;
  savingsRate: number;
}

export interface Cashflow {
  summary: CashflowSummary;
  byCategory: CashflowCategory[];
  byMerchant: CashflowMerchant[];
}

export interface CashflowCategory {
  category: Category;
  sum: number;
  count: number;
}

export interface CashflowMerchant {
  merchant: Merchant;
  sum: number;
  count: number;
}

// ============================================================================
// Holdings Types
// ============================================================================

export interface Holding {
  id: string;
  quantity: number;
  basis?: number;
  value: number;
  security: Security;
  account: Account;
}

export interface Security {
  id: string;
  name: string;
  ticker?: string;
  typeDisplay: string;
  currentPrice?: number;
  closingPrice?: number;
  oneDayChangePercent?: number;
}

// ============================================================================
// Goals Types
// ============================================================================

export interface Goal {
  id: string;
  name: string;
  icon?: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  completedAt?: string;
  archivedAt?: string;
  priority: number;
  imageStorageProvider?: string;
  imageStorageProviderId?: string;
  plannedContributions: PlannedContribution[];
}

export interface PlannedContribution {
  id: string;
  amount: number;
  startDate: string;
  frequency: string;
}

// ============================================================================
// Subscription Types
// ============================================================================

export interface Subscription {
  id: string;
  paymentSource: string;
  referralCode: string;
  isOnFreeTrial: boolean;
  hasPremiumEntitlement: boolean;
}

// ============================================================================
// Recurring Transaction Types
// ============================================================================

export interface RecurringTransaction {
  id: string;
  stream: RecurringTransactionStream;
  date: string;
  amount: number;
  merchant: Merchant;
  category: Category;
  account: Account;
  isCompleted: boolean;
  isPast: boolean;
}

// ============================================================================
// API Response Types
// ============================================================================

export interface GetAccountsResponse {
  accounts: Account[];
}

export interface GetAccountTypeOptionsResponse {
  accountTypeOptions: AccountTypeOption[];
}

export interface GetAccountHistoryResponse {
  account: {
    id: string;
    displayName: string;
    snapshots: AccountSnapshot[];
  };
}

export interface GetTransactionsResponse {
  allTransactions: {
    totalCount: number;
    results: Transaction[];
  };
  transactionRules: unknown[];
}

export interface GetCategoriesResponse {
  categories: Category[];
}

export interface GetTagsResponse {
  householdTransactionTags: Tag[];
}

export interface GetHoldingsResponse {
  portfolio: {
    aggregateHoldings: {
      edges: Array<{
        node: Holding;
      }>;
    };
  };
}

export interface GetBudgetsResponse {
  budgetData: Budget;
}

export interface GetCashflowResponse {
  byCategory: {
    summary: CashflowSummary;
  };
  cashflowSummary: CashflowSummary;
}

export interface GetSubscriptionResponse {
  subscription: Subscription;
}

export interface GetInstitutionsResponse {
  credentials: Credential[];
  subscription: Subscription;
}

export interface GetRecurringTransactionsResponse {
  recurringTransactionItems: RecurringTransaction[];
}

// ============================================================================
// Mutation Input Types
// ============================================================================

export interface CreateTransactionInput {
  accountId: string;
  date: string;
  amount: number;
  merchantName: string;
  categoryId?: string;
  notes?: string;
}

export interface UpdateTransactionInput {
  id: string;
  amount?: number;
  date?: string;
  categoryId?: string;
  merchantName?: string;
  notes?: string;
  hideFromReports?: boolean;
  needsReview?: boolean;
  goalId?: string;
}

export interface CreateAccountInput {
  type: string;
  subtype: string;
  name: string;
  balance: number;
  includeInNetWorth?: boolean;
}

export interface UpdateAccountInput {
  id: string;
  name?: string;
  balance?: number;
  includeInNetWorth?: boolean;
  hideFromList?: boolean;
  hideTransactionsFromReports?: boolean;
}

export interface CreateCategoryInput {
  name: string;
  groupId: string;
  icon?: string;
  rolloverEnabled?: boolean;
  rolloverStartMonth?: string;
}

export interface CreateTagInput {
  name: string;
  color: string;
}

export interface SetTransactionTagsInput {
  transactionId: string;
  tagIds: string[];
}

export interface UpdateBudgetInput {
  categoryId?: string;
  categoryGroupId?: string;
  amount: number;
  startDate: string;
  applyToFuture?: boolean;
}

export interface SplitTransactionInput {
  transactionId: string;
  splits: Array<{
    merchantName: string;
    amount: number;
    categoryId: string;
    notes?: string;
  }>;
}

// ============================================================================
// Error Types
// ============================================================================

export class RequireMFAError extends Error {
  constructor(message = 'MFA is required') {
    super(message);
    this.name = 'RequireMFAError';
  }
}

export class LoginFailedError extends Error {
  constructor(message = 'Login failed') {
    super(message);
    this.name = 'LoginFailedError';
  }
}

export class SessionExpiredError extends Error {
  constructor(message = 'Session expired') {
    super(message);
    this.name = 'SessionExpiredError';
  }
}

export class RequestFailedError extends Error {
  constructor(message: string, public statusCode?: number, public response?: unknown) {
    super(message);
    this.name = 'RequestFailedError';
  }
}
