# ts-monarch

A TypeScript client for the [Monarch Money](https://www.monarchmoney.com/) API.

Built because we needed a TypeScript-native solution for integrating Monarch Money with Supabase Edge Functions and other TypeScript-first backends. The existing Python library is excellent, but when your stack is TypeScript end-to-end, you need a TypeScript client.

## Why This Exists

We're building financial tooling on Supabase, which means:
- Edge Functions in TypeScript
- Type safety across the entire stack
- No Python runtime available

This library is a TypeScript port of the fantastic [monarchmoney](https://github.com/hammem/monarchmoney) Python library by [@hammem](https://github.com/hammem). Huge thanks to that project for reverse-engineering the Monarch Money API and providing a clear reference implementation.

## Installation

```bash
npm install ts-monarch
```

## Quick Start

```typescript
import { MonarchMoney, RequireMFAError } from 'ts-monarch';

const mm = new MonarchMoney();

// Login
try {
  await mm.login('you@email.com', 'your-password');
} catch (e) {
  if (e instanceof RequireMFAError) {
    // MFA required - get code from authenticator app
    await mm.multiFactorAuthenticate('you@email.com', 'your-password', '123456');
  }
}

// Save session for later (saves to ~/.mm/mm_session.json)
await mm.saveSession();

// Get your accounts
const accounts = await mm.getAccounts();
console.log(accounts);

// Get recent transactions
const { transactions } = await mm.getTransactions({ limit: 50 });
console.log(transactions);
```

## Session Management

Save and restore sessions to avoid logging in every time:

```typescript
const mm = new MonarchMoney();

// Try to load existing session
try {
  await mm.loadSession();
  console.log('Session loaded!');
} catch {
  // No session found, need to login
  await mm.login('you@email.com', 'your-password');
  await mm.saveSession();
}
```

Or set a token directly (useful in serverless environments):

```typescript
const mm = new MonarchMoney();
mm.setToken(process.env.MONARCH_TOKEN);
```

## API Reference

### Authentication

| Method | Description |
|--------|-------------|
| `login(email, password)` | Login with credentials. Throws `RequireMFAError` if MFA required. |
| `multiFactorAuthenticate(email, password, code)` | Complete MFA authentication |
| `saveSession(filepath?)` | Save session to file (default: `~/.mm/mm_session.json`) |
| `loadSession(filepath?)` | Load session from file |
| `setToken(token)` | Set auth token directly |
| `isLoggedIn()` | Check if authenticated |
| `logout()` | Clear current session |

### Accounts

| Method | Description |
|--------|-------------|
| `getAccounts()` | Get all accounts |
| `getAccountTypeOptions()` | Get available account types for manual accounts |
| `getAccountHistory(accountId, startDate?, endDate?)` | Get account history and snapshots |
| `getAccountRecentBalances(startDate)` | Get recent balances for all accounts |
| `getAggregateSnapshots(startDate, endDate, accountIds?)` | Get aggregate balance snapshots |
| `getHoldings()` | Get investment holdings |
| `createManualAccount(input)` | Create a manual account |
| `updateAccount(input)` | Update an account |
| `deleteAccount(accountId)` | Delete an account |
| `requestAccountsRefresh()` | Request refresh of connected accounts |
| `requestAccountsRefreshAndWait(maxWaitMs?, pollIntervalMs?)` | Refresh and wait for completion |
| `isAccountsRefreshComplete()` | Check if refresh is complete |

### Transactions

| Method | Description |
|--------|-------------|
| `getTransactions(options?)` | Get transactions with pagination and filters |
| `getAllTransactions(filters?)` | Get all transactions (handles pagination) |
| `getTransactionDetails(transactionId)` | Get single transaction details |
| `getTransactionSplits(transactionId)` | Get transaction split details |
| `getTransactionsSummary(filters?)` | Get transaction count and sum |
| `createTransaction(input)` | Create a transaction |
| `updateTransaction(input)` | Update a transaction |
| `deleteTransaction(transactionId)` | Delete a transaction |
| `splitTransaction(input)` | Split a transaction |

### Categories & Tags

| Method | Description |
|--------|-------------|
| `getCategories()` | Get all categories |
| `getCategoryGroups()` | Get category groups with categories |
| `createCategory(input)` | Create a category |
| `deleteCategory(categoryId)` | Delete a category |
| `getTags()` | Get all tags |
| `createTag(input)` | Create a tag |
| `setTransactionTags(input)` | Set tags on a transaction |

### Budgets & Cashflow

| Method | Description |
|--------|-------------|
| `getBudgets(startDate, endDate)` | Get budgets for date range |
| `updateBudget(input)` | Update a budget item |
| `getCashflow(startDate, endDate, filters?)` | Get cashflow data |
| `getCashflowSummary(startDate, endDate)` | Get cashflow summary |

### Other

| Method | Description |
|--------|-------------|
| `getSubscriptionDetails()` | Get subscription info |
| `getInstitutions()` | Get connected institutions |
| `getRecurringTransactions(startDate, endDate)` | Get upcoming recurring transactions |

## Filtering Transactions

```typescript
const { transactions } = await mm.getTransactions({
  limit: 100,
  offset: 0,
  filters: {
    startDate: '2024-01-01',
    endDate: '2024-12-31',
    categories: ['category-uuid-1', 'category-uuid-2'],
    accounts: ['account-uuid'],
    search: 'coffee',
    needsReview: true,
  },
  orderBy: 'date',
});
```

## Error Handling

The library throws specific errors you can catch:

```typescript
import {
  MonarchMoney,
  RequireMFAError,
  LoginFailedError,
  SessionExpiredError,
  RequestFailedError
} from 'ts-monarch';

try {
  await mm.login(email, password);
} catch (e) {
  if (e instanceof RequireMFAError) {
    // Prompt user for MFA code
  } else if (e instanceof LoginFailedError) {
    // Invalid credentials
  }
}

try {
  const accounts = await mm.getAccounts();
} catch (e) {
  if (e instanceof SessionExpiredError) {
    // Need to re-authenticate
  } else if (e instanceof RequestFailedError) {
    // API request failed
    console.error(e.message, e.statusCode, e.response);
  }
}
```

## Using with Supabase Edge Functions

```typescript
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { MonarchMoney } from 'ts-monarch';

serve(async (req) => {
  const mm = new MonarchMoney();
  mm.setToken(Deno.env.get('MONARCH_TOKEN')!);

  const accounts = await mm.getAccounts();

  return new Response(JSON.stringify(accounts), {
    headers: { 'Content-Type': 'application/json' },
  });
});
```

## Credits

This library is a TypeScript port of the [monarchmoney](https://github.com/hammem/monarchmoney) Python library. All credit for reverse-engineering the Monarch Money API goes to [@hammem](https://github.com/hammem) and the contributors to that project.

## Disclaimer

This is an unofficial, community-maintained library. It is not affiliated with, officially maintained, or endorsed by Monarch Money. Use at your own risk.

## License

ISC
