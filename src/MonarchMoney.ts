import fetch from 'node-fetch';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';

import {
  MonarchMoneyConfig,
  Session,
  Account,
  AccountTypeOption,
  Transaction,
  Category,
  Tag,
  Holding,
  Budget,
  CashflowSummary,
  Subscription,
  Credential,
  RecurringTransaction,
  TransactionFilters,
  CreateTransactionInput,
  UpdateTransactionInput,
  CreateAccountInput,
  UpdateAccountInput,
  CreateCategoryInput,
  CreateTagInput,
  SetTransactionTagsInput,
  UpdateBudgetInput,
  SplitTransactionInput,
  RequireMFAError,
  LoginFailedError,
  SessionExpiredError,
  RequestFailedError,
} from './types';

import * as queries from './queries';

const DEFAULT_SESSION_DIR = '.mm';
const DEFAULT_SESSION_FILE = 'mm_session.json';
const AUTH_URL = 'https://api.monarchmoney.com/auth/login/';
const MFA_URL = 'https://api.monarchmoney.com/auth/mfa/';
const GRAPHQL_URL = 'https://api.monarchmoney.com/graphql';

export class MonarchMoney {
  private token: string | null = null;
  private sessionFile: string;
  private timeout: number;

  constructor(config: MonarchMoneyConfig = {}) {
    const sessionDir = path.join(os.homedir(), DEFAULT_SESSION_DIR);
    this.sessionFile = config.sessionFile ?? path.join(sessionDir, DEFAULT_SESSION_FILE);
    this.timeout = config.timeout ?? 30000;
  }

  // ============================================================================
  // Authentication Methods
  // ============================================================================

  /**
   * Login with email and password. Throws RequireMFAError if MFA is required.
   */
  async login(email: string, password: string, useMfaSupportFlag = true): Promise<void> {
    const body: Record<string, unknown> = {
      username: email,
      password: password,
    };

    if (useMfaSupportFlag) {
      body.trusted_device = false;
      body.supports_mfa = true;
    }

    const response = await fetch(AUTH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (response.status === 403) {
      throw new RequireMFAError('MFA is required. Call multiFactorAuthenticate() with your MFA code.');
    }

    if (!response.ok) {
      throw new LoginFailedError(`Login failed with status ${response.status}`);
    }

    const data = await response.json() as { token?: string };

    if (!data.token) {
      throw new LoginFailedError('Login response did not contain a token');
    }

    this.token = data.token;
  }

  /**
   * Complete MFA authentication with TOTP code.
   */
  async multiFactorAuthenticate(email: string, password: string, code: string): Promise<void> {
    const response = await fetch(MFA_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: email,
        password: password,
        totp: code,
      }),
    });

    if (!response.ok) {
      throw new LoginFailedError(`MFA authentication failed with status ${response.status}`);
    }

    const data = await response.json() as { token?: string };

    if (!data.token) {
      throw new LoginFailedError('MFA response did not contain a token');
    }

    this.token = data.token;
  }

  /**
   * Save the current session to a file.
   */
  async saveSession(filepath?: string): Promise<void> {
    if (!this.token) {
      throw new Error('No session to save. Please login first.');
    }

    const savePath = filepath ?? this.sessionFile;
    const dir = path.dirname(savePath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const session: Session = { token: this.token };
    fs.writeFileSync(savePath, JSON.stringify(session, null, 2));
  }

  /**
   * Load a session from a file.
   */
  async loadSession(filepath?: string): Promise<void> {
    const loadPath = filepath ?? this.sessionFile;

    if (!fs.existsSync(loadPath)) {
      throw new Error(`Session file not found: ${loadPath}`);
    }

    const content = fs.readFileSync(loadPath, 'utf-8');
    const session: Session = JSON.parse(content);

    if (!session.token) {
      throw new Error('Invalid session file: no token found');
    }

    this.token = session.token;
  }

  /**
   * Check if there is an active session.
   */
  isLoggedIn(): boolean {
    return this.token !== null;
  }

  /**
   * Clear the current session.
   */
  logout(): void {
    this.token = null;
  }

  /**
   * Set the token directly (useful for testing or external auth).
   */
  setToken(token: string): void {
    this.token = token;
  }

  // ============================================================================
  // Private GraphQL Methods
  // ============================================================================

  private async graphqlRequest<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
    if (!this.token) {
      throw new SessionExpiredError('Not logged in. Please login first.');
    }

    const response = await fetch(GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Token ${this.token}`,
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    });

    if (response.status === 401) {
      throw new SessionExpiredError('Session expired. Please login again.');
    }

    if (!response.ok) {
      throw new RequestFailedError(
        `GraphQL request failed with status ${response.status}`,
        response.status
      );
    }

    const result = await response.json() as { data?: T; errors?: Array<{ message: string }> };

    if (result.errors && result.errors.length > 0) {
      throw new RequestFailedError(
        `GraphQL errors: ${result.errors.map(e => e.message).join(', ')}`,
        undefined,
        result.errors
      );
    }

    return result.data as T;
  }

  // ============================================================================
  // Account Methods
  // ============================================================================

  /**
   * Get all accounts.
   */
  async getAccounts(): Promise<Account[]> {
    const data = await this.graphqlRequest<{ accounts: Account[] }>(queries.GET_ACCOUNTS);
    return data.accounts;
  }

  /**
   * Get account type options for creating manual accounts.
   */
  async getAccountTypeOptions(): Promise<AccountTypeOption[]> {
    const data = await this.graphqlRequest<{ accountTypeOptions: AccountTypeOption[] }>(
      queries.GET_ACCOUNT_TYPE_OPTIONS
    );
    return data.accountTypeOptions;
  }

  /**
   * Get account history and snapshots.
   */
  async getAccountHistory(accountId: string, startDate?: string, endDate?: string): Promise<unknown> {
    const filters: Record<string, unknown> = {};
    if (startDate) filters.startDate = startDate;
    if (endDate) filters.endDate = endDate;

    const data = await this.graphqlRequest<{ account: unknown }>(
      queries.GET_ACCOUNT_HISTORY,
      { id: accountId, filters: Object.keys(filters).length > 0 ? filters : undefined }
    );
    return data.account;
  }

  /**
   * Get recent balances for all accounts starting from a date.
   */
  async getAccountRecentBalances(startDate: string): Promise<unknown> {
    const data = await this.graphqlRequest<{ accounts: unknown[] }>(
      queries.GET_ACCOUNT_RECENT_BALANCES,
      { startDate }
    );
    return data.accounts;
  }

  /**
   * Get snapshots by account type.
   */
  async getSnapshotsByAccountType(
    startDate: string,
    timeframe: 'yearly' | 'monthly' | 'daily' = 'monthly'
  ): Promise<unknown> {
    const data = await this.graphqlRequest<{ snapshotsByAccountType: unknown[] }>(
      queries.GET_SNAPSHOTS_BY_ACCOUNT_TYPE,
      { startDate, timeframe: timeframe.toUpperCase() }
    );
    return data.snapshotsByAccountType;
  }

  /**
   * Get aggregate snapshots across all accounts.
   */
  async getAggregateSnapshots(
    startDate: string,
    endDate: string,
    accountIds?: string[]
  ): Promise<unknown> {
    const data = await this.graphqlRequest<{ aggregateSnapshots: unknown[] }>(
      queries.GET_AGGREGATE_SNAPSHOTS,
      { startDate, endDate, accountIds }
    );
    return data.aggregateSnapshots;
  }

  /**
   * Get holdings (investments).
   */
  async getHoldings(): Promise<Holding[]> {
    const data = await this.graphqlRequest<{
      portfolio: {
        aggregateHoldings: {
          edges: Array<{ node: Holding }>;
        };
      };
    }>(queries.GET_HOLDINGS);
    return data.portfolio.aggregateHoldings.edges.map(e => e.node);
  }

  /**
   * Create a manual account.
   */
  async createManualAccount(input: CreateAccountInput): Promise<Account> {
    const data = await this.graphqlRequest<{
      createManualAccount: {
        account: Account;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.CREATE_MANUAL_ACCOUNT, {
      input: {
        type: input.type,
        subtype: input.subtype,
        displayName: input.name,
        startingBalance: input.balance,
        includeInNetWorth: input.includeInNetWorth ?? true,
      },
    });

    if (data.createManualAccount.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to create account: ${JSON.stringify(data.createManualAccount.errors)}`,
        undefined,
        data.createManualAccount.errors
      );
    }

    return data.createManualAccount.account;
  }

  /**
   * Update an account.
   */
  async updateAccount(input: UpdateAccountInput): Promise<Account> {
    const data = await this.graphqlRequest<{
      updateAccount: {
        account: Account;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.UPDATE_ACCOUNT, { input });

    if (data.updateAccount.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to update account: ${JSON.stringify(data.updateAccount.errors)}`,
        undefined,
        data.updateAccount.errors
      );
    }

    return data.updateAccount.account;
  }

  /**
   * Delete an account.
   */
  async deleteAccount(accountId: string): Promise<boolean> {
    const data = await this.graphqlRequest<{
      deleteAccount: {
        deleted: boolean;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.DELETE_ACCOUNT, { id: accountId });

    if (data.deleteAccount.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to delete account: ${JSON.stringify(data.deleteAccount.errors)}`,
        undefined,
        data.deleteAccount.errors
      );
    }

    return data.deleteAccount.deleted;
  }

  /**
   * Request a refresh of all connected accounts.
   */
  async requestAccountsRefresh(): Promise<boolean> {
    const data = await this.graphqlRequest<{
      forceRefreshAccounts: {
        success: boolean;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.REFRESH_ACCOUNTS);

    return data.forceRefreshAccounts.success;
  }

  /**
   * Check if accounts refresh is complete.
   */
  async isAccountsRefreshComplete(): Promise<boolean> {
    const data = await this.graphqlRequest<{
      accounts: Array<{ hasSyncInProgress: boolean }>;
    }>(queries.CHECK_ACCOUNTS_REFRESH_STATUS);

    return !data.accounts.some(a => a.hasSyncInProgress);
  }

  /**
   * Request accounts refresh and wait for completion.
   */
  async requestAccountsRefreshAndWait(
    maxWaitMs = 300000,
    pollIntervalMs = 5000
  ): Promise<boolean> {
    const success = await this.requestAccountsRefresh();
    if (!success) return false;

    const startTime = Date.now();
    while (Date.now() - startTime < maxWaitMs) {
      await this.sleep(pollIntervalMs);
      if (await this.isAccountsRefreshComplete()) {
        return true;
      }
    }

    return false;
  }

  // ============================================================================
  // Transaction Methods
  // ============================================================================

  /**
   * Get transactions with optional filters and pagination.
   */
  async getTransactions(options: {
    limit?: number;
    offset?: number;
    filters?: TransactionFilters;
    orderBy?: string;
  } = {}): Promise<{ totalCount: number; transactions: Transaction[] }> {
    const { limit = 100, offset = 0, filters, orderBy = 'date' } = options;

    const graphqlFilters: Record<string, unknown> = {};
    if (filters?.search) graphqlFilters.search = filters.search;
    if (filters?.categories) graphqlFilters.categories = filters.categories;
    if (filters?.accounts) graphqlFilters.accounts = filters.accounts;
    if (filters?.tags) graphqlFilters.tags = filters.tags;
    if (filters?.startDate) graphqlFilters.startDate = filters.startDate;
    if (filters?.endDate) graphqlFilters.endDate = filters.endDate;
    if (filters?.hasAttachments !== undefined) graphqlFilters.hasAttachments = filters.hasAttachments;
    if (filters?.hasNotes !== undefined) graphqlFilters.hasNotes = filters.hasNotes;
    if (filters?.hideFromReports !== undefined) graphqlFilters.hideFromReports = filters.hideFromReports;
    if (filters?.isRecurring !== undefined) graphqlFilters.isRecurring = filters.isRecurring;
    if (filters?.needsReview !== undefined) graphqlFilters.needsReview = filters.needsReview;

    const data = await this.graphqlRequest<{
      allTransactions: {
        totalCount: number;
        results: Transaction[];
      };
    }>(queries.GET_TRANSACTIONS, {
      limit,
      offset,
      filters: Object.keys(graphqlFilters).length > 0 ? graphqlFilters : undefined,
      orderBy,
    });

    return {
      totalCount: data.allTransactions.totalCount,
      transactions: data.allTransactions.results,
    };
  }

  /**
   * Get all transactions (handles pagination automatically).
   */
  async getAllTransactions(filters?: TransactionFilters): Promise<Transaction[]> {
    const allTransactions: Transaction[] = [];
    let offset = 0;
    const limit = 500;

    while (true) {
      const { totalCount, transactions } = await this.getTransactions({
        limit,
        offset,
        filters,
      });

      allTransactions.push(...transactions);

      if (allTransactions.length >= totalCount || transactions.length === 0) {
        break;
      }

      offset += limit;
    }

    return allTransactions;
  }

  /**
   * Get a single transaction by ID.
   */
  async getTransactionDetails(transactionId: string): Promise<Transaction> {
    const data = await this.graphqlRequest<{ getTransaction: Transaction }>(
      queries.GET_TRANSACTION_DETAILS,
      { id: transactionId }
    );
    return data.getTransaction;
  }

  /**
   * Get transaction splits.
   */
  async getTransactionSplits(transactionId: string): Promise<unknown> {
    const data = await this.graphqlRequest<{ getTransaction: unknown }>(
      queries.GET_TRANSACTION_SPLITS,
      { id: transactionId }
    );
    return data.getTransaction;
  }

  /**
   * Get transaction summary (count and total amount).
   */
  async getTransactionsSummary(filters?: TransactionFilters): Promise<{ totalCount: number; sum: number }> {
    const graphqlFilters: Record<string, unknown> = {};
    if (filters?.startDate) graphqlFilters.startDate = filters.startDate;
    if (filters?.endDate) graphqlFilters.endDate = filters.endDate;
    if (filters?.categories) graphqlFilters.categories = filters.categories;
    if (filters?.accounts) graphqlFilters.accounts = filters.accounts;

    const data = await this.graphqlRequest<{
      allTransactions: { totalCount: number };
      aggregates: { sum: number };
    }>(queries.GET_TRANSACTIONS_SUMMARY, {
      filters: Object.keys(graphqlFilters).length > 0 ? graphqlFilters : undefined,
    });

    return {
      totalCount: data.allTransactions.totalCount,
      sum: data.aggregates.sum,
    };
  }

  /**
   * Create a transaction.
   */
  async createTransaction(input: CreateTransactionInput): Promise<Transaction> {
    const data = await this.graphqlRequest<{
      createTransaction: {
        transaction: Transaction;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.CREATE_TRANSACTION, {
      input: {
        accountId: input.accountId,
        date: input.date,
        amount: input.amount,
        merchantName: input.merchantName,
        categoryId: input.categoryId,
        notes: input.notes,
      },
    });

    if (data.createTransaction.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to create transaction: ${JSON.stringify(data.createTransaction.errors)}`,
        undefined,
        data.createTransaction.errors
      );
    }

    return data.createTransaction.transaction;
  }

  /**
   * Update a transaction.
   */
  async updateTransaction(input: UpdateTransactionInput): Promise<Transaction> {
    const data = await this.graphqlRequest<{
      updateTransaction: {
        transaction: Transaction;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.UPDATE_TRANSACTION, { input });

    if (data.updateTransaction.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to update transaction: ${JSON.stringify(data.updateTransaction.errors)}`,
        undefined,
        data.updateTransaction.errors
      );
    }

    return data.updateTransaction.transaction;
  }

  /**
   * Delete a transaction.
   */
  async deleteTransaction(transactionId: string): Promise<boolean> {
    const data = await this.graphqlRequest<{
      deleteTransaction: {
        deleted: boolean;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.DELETE_TRANSACTION, { id: transactionId });

    if (data.deleteTransaction.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to delete transaction: ${JSON.stringify(data.deleteTransaction.errors)}`,
        undefined,
        data.deleteTransaction.errors
      );
    }

    return data.deleteTransaction.deleted;
  }

  /**
   * Split a transaction.
   */
  async splitTransaction(input: SplitTransactionInput): Promise<Transaction> {
    const data = await this.graphqlRequest<{
      splitTransaction: {
        transaction: Transaction;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.SPLIT_TRANSACTION, {
      input: {
        transactionId: input.transactionId,
        splitData: input.splits,
      },
    });

    if (data.splitTransaction.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to split transaction: ${JSON.stringify(data.splitTransaction.errors)}`,
        undefined,
        data.splitTransaction.errors
      );
    }

    return data.splitTransaction.transaction;
  }

  // ============================================================================
  // Category Methods
  // ============================================================================

  /**
   * Get all categories.
   */
  async getCategories(): Promise<Category[]> {
    const data = await this.graphqlRequest<{ categories: Category[] }>(queries.GET_CATEGORIES);
    return data.categories;
  }

  /**
   * Get category groups with categories.
   */
  async getCategoryGroups(): Promise<unknown> {
    const data = await this.graphqlRequest<{ categoryGroups: unknown[] }>(queries.GET_CATEGORY_GROUPS);
    return data.categoryGroups;
  }

  /**
   * Create a category.
   */
  async createCategory(input: CreateCategoryInput): Promise<Category> {
    const data = await this.graphqlRequest<{
      createCategory: {
        category: Category;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.CREATE_CATEGORY, {
      input: {
        name: input.name,
        groupId: input.groupId,
        icon: input.icon,
        rolloverEnabled: input.rolloverEnabled ?? false,
        rolloverStartMonth: input.rolloverStartMonth,
      },
    });

    if (data.createCategory.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to create category: ${JSON.stringify(data.createCategory.errors)}`,
        undefined,
        data.createCategory.errors
      );
    }

    return data.createCategory.category;
  }

  /**
   * Delete a category.
   */
  async deleteCategory(categoryId: string): Promise<boolean> {
    const data = await this.graphqlRequest<{
      deleteCategory: {
        deleted: boolean;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.DELETE_CATEGORY, { id: categoryId });

    if (data.deleteCategory.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to delete category: ${JSON.stringify(data.deleteCategory.errors)}`,
        undefined,
        data.deleteCategory.errors
      );
    }

    return data.deleteCategory.deleted;
  }

  // ============================================================================
  // Tag Methods
  // ============================================================================

  /**
   * Get all tags.
   */
  async getTags(): Promise<Tag[]> {
    const data = await this.graphqlRequest<{ householdTransactionTags: Tag[] }>(queries.GET_TAGS);
    return data.householdTransactionTags;
  }

  /**
   * Create a tag.
   */
  async createTag(input: CreateTagInput): Promise<Tag> {
    const data = await this.graphqlRequest<{
      createTransactionTag: {
        tag: Tag;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.CREATE_TAG, { input });

    if (data.createTransactionTag.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to create tag: ${JSON.stringify(data.createTransactionTag.errors)}`,
        undefined,
        data.createTransactionTag.errors
      );
    }

    return data.createTransactionTag.tag;
  }

  /**
   * Set tags on a transaction.
   */
  async setTransactionTags(input: SetTransactionTagsInput): Promise<Transaction> {
    const data = await this.graphqlRequest<{
      setTransactionTags: {
        transaction: Transaction;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.SET_TRANSACTION_TAGS, {
      input: {
        transactionId: input.transactionId,
        tagIds: input.tagIds,
      },
    });

    if (data.setTransactionTags.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to set transaction tags: ${JSON.stringify(data.setTransactionTags.errors)}`,
        undefined,
        data.setTransactionTags.errors
      );
    }

    return data.setTransactionTags.transaction;
  }

  // ============================================================================
  // Budget Methods
  // ============================================================================

  /**
   * Get budgets for a date range.
   */
  async getBudgets(startDate: string, endDate: string): Promise<Budget> {
    const data = await this.graphqlRequest<{ budgetData: Budget }>(
      queries.GET_BUDGETS,
      { startDate, endDate }
    );
    return data.budgetData;
  }

  /**
   * Update a budget item.
   */
  async updateBudget(input: UpdateBudgetInput): Promise<unknown> {
    const data = await this.graphqlRequest<{
      updateBudgetItem: {
        budgetItem: unknown;
        errors: Array<{ field: string; messages: string[] }>;
      };
    }>(queries.UPDATE_BUDGET, {
      input: {
        categoryId: input.categoryId,
        categoryGroupId: input.categoryGroupId,
        amount: input.amount,
        startDate: input.startDate,
        applyToFuture: input.applyToFuture ?? false,
      },
    });

    if (data.updateBudgetItem.errors?.length > 0) {
      throw new RequestFailedError(
        `Failed to update budget: ${JSON.stringify(data.updateBudgetItem.errors)}`,
        undefined,
        data.updateBudgetItem.errors
      );
    }

    return data.updateBudgetItem.budgetItem;
  }

  // ============================================================================
  // Cashflow Methods
  // ============================================================================

  /**
   * Get cashflow data for a date range.
   */
  async getCashflow(startDate: string, endDate: string, filters?: TransactionFilters): Promise<unknown> {
    const graphqlFilters: Record<string, unknown> = {
      startDate,
      endDate,
    };
    if (filters?.categories) graphqlFilters.categories = filters.categories;
    if (filters?.accounts) graphqlFilters.accounts = filters.accounts;

    const data = await this.graphqlRequest<unknown>(queries.GET_CASHFLOW, {
      startDate,
      endDate,
      filters: graphqlFilters,
    });
    return data;
  }

  /**
   * Get cashflow summary for a date range.
   */
  async getCashflowSummary(startDate: string, endDate: string): Promise<CashflowSummary> {
    const data = await this.graphqlRequest<{ cashflowSummary: CashflowSummary }>(
      queries.GET_CASHFLOW_SUMMARY,
      { startDate, endDate }
    );
    return data.cashflowSummary;
  }

  // ============================================================================
  // Subscription & Institution Methods
  // ============================================================================

  /**
   * Get subscription details.
   */
  async getSubscriptionDetails(): Promise<Subscription> {
    const data = await this.graphqlRequest<{ subscription: Subscription }>(queries.GET_SUBSCRIPTION);
    return data.subscription;
  }

  /**
   * Get connected institutions.
   */
  async getInstitutions(): Promise<{ credentials: Credential[]; subscription: Subscription }> {
    const data = await this.graphqlRequest<{
      credentials: Credential[];
      subscription: Subscription;
    }>(queries.GET_INSTITUTIONS);
    return data;
  }

  // ============================================================================
  // Recurring Transaction Methods
  // ============================================================================

  /**
   * Get upcoming recurring transactions.
   */
  async getRecurringTransactions(startDate: string, endDate: string): Promise<RecurringTransaction[]> {
    const data = await this.graphqlRequest<{ recurringTransactionItems: RecurringTransaction[] }>(
      queries.GET_RECURRING_TRANSACTIONS,
      { startDate, endDate }
    );
    return data.recurringTransactionItems;
  }

  // ============================================================================
  // Utility Methods
  // ============================================================================

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
