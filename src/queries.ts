// ============================================================================
// GraphQL Queries
// ============================================================================

export const GET_ACCOUNTS = `
  query GetAccounts {
    accounts {
      id
      displayName
      syncDisabled
      deactivatedAt
      isHidden
      isAsset
      mask
      createdAt
      updatedAt
      displayLastUpdatedAt
      currentBalance
      displayBalance
      includeInNetWorth
      hideFromList
      hideTransactionsFromReports
      includeBalanceInNetWorth
      includeInGoalBalance
      dataProvider
      dataProviderAccountId
      isManual
      transactionsCount
      holdingsCount
      manualInvestmentsTrackingMethod
      order
      icon
      logoUrl
      type {
        name
        display
        group
      }
      subtype {
        name
        display
      }
      credential {
        id
        updateRequired
        disconnectedFromDataProvider
        dataProvider
        institution {
          id
          name
          logo
          primaryColor
          url
        }
      }
      institution {
        id
        name
        logo
        primaryColor
        url
      }
    }
  }
`;

export const GET_ACCOUNT_TYPE_OPTIONS = `
  query GetAccountTypeOptions {
    accountTypeOptions {
      type {
        name
        display
        group
      }
      subtypes {
        name
        display
      }
    }
  }
`;

export const GET_ACCOUNT_HISTORY = `
  query AccountDetails_getAccount($id: UUID!, $filters: TransactionFilterInput) {
    account(id: $id) {
      id
      displayName
      snapshots {
        date
        signedBalance
      }
      transactions(filters: $filters) {
        id
        amount
        date
        merchant {
          id
          name
        }
        category {
          id
          name
        }
      }
    }
  }
`;

export const GET_ACCOUNT_RECENT_BALANCES = `
  query GetAccountRecentBalances($startDate: Date!) {
    accounts {
      id
      displayName
      recentBalances(startDate: $startDate) {
        date
        signedBalance
      }
    }
  }
`;

export const GET_SNAPSHOTS_BY_ACCOUNT_TYPE = `
  query GetSnapshotsByAccountType($startDate: Date!, $timeframe: PortfolioTimeframe!) {
    snapshotsByAccountType(startDate: $startDate, timeframe: $timeframe) {
      accountType
      month
      balance
    }
  }
`;

export const GET_AGGREGATE_SNAPSHOTS = `
  query GetAggregateSnapshots($startDate: Date!, $endDate: Date!, $accountIds: [UUID!]) {
    aggregateSnapshots(startDate: $startDate, endDate: $endDate, accountIds: $accountIds) {
      date
      balance
    }
  }
`;

export const GET_TRANSACTIONS = `
  query GetTransactionsList($offset: Int, $limit: Int, $filters: TransactionFilterInput, $orderBy: TransactionOrdering) {
    allTransactions(filters: $filters) {
      totalCount
      results(offset: $offset, limit: $limit, orderBy: $orderBy) {
        id
        amount
        pending
        date
        hideFromReports
        plaidName
        notes
        isRecurring
        reviewStatus
        needsReview
        dataProviderDescription
        isSplitTransaction
        createdAt
        updatedAt
        originalDate
        category {
          id
          name
          icon
        }
        merchant {
          id
          name
          logoUrl
          transactionsCount
          recurringTransactionStream {
            id
            frequency
            isActive
          }
        }
        account {
          id
          displayName
          icon
          logoUrl
        }
        tags {
          id
          name
          color
          order
        }
        attachments {
          id
          filename
          originalAssetUrl
          publicId
          sizeBytes
        }
        goal {
          id
          name
        }
      }
    }
  }
`;

export const GET_TRANSACTIONS_SUMMARY = `
  query GetTransactionsPage($filters: TransactionFilterInput) {
    allTransactions(filters: $filters) {
      totalCount
    }
    aggregates(filters: $filters) {
      sum
    }
  }
`;

export const GET_TRANSACTION_DETAILS = `
  query GetTransactionDrawer($id: UUID!) {
    getTransaction(id: $id) {
      id
      amount
      pending
      date
      hideFromReports
      plaidName
      notes
      isRecurring
      reviewStatus
      needsReview
      dataProviderDescription
      isSplitTransaction
      createdAt
      updatedAt
      originalDate
      category {
        id
        name
        icon
        group {
          id
          name
          type
        }
      }
      merchant {
        id
        name
        logoUrl
        transactionsCount
      }
      account {
        id
        displayName
        icon
        logoUrl
        mask
      }
      tags {
        id
        name
        color
        order
      }
      attachments {
        id
        filename
        originalAssetUrl
        publicId
        sizeBytes
      }
      goal {
        id
        name
        icon
      }
      splitTransactions {
        id
        amount
        merchant {
          id
          name
        }
        category {
          id
          name
        }
        notes
        goal {
          id
          name
        }
      }
    }
  }
`;

export const GET_TRANSACTION_SPLITS = `
  query TransactionSplitQuery($id: UUID!) {
    getTransaction(id: $id) {
      id
      amount
      splitTransactions {
        id
        amount
        merchant {
          id
          name
        }
        category {
          id
          name
        }
        notes
        goal {
          id
          name
        }
      }
    }
  }
`;

export const GET_CATEGORIES = `
  query GetCategories {
    categories {
      id
      name
      icon
      order
      group {
        id
        name
        type
      }
    }
  }
`;

export const GET_CATEGORY_GROUPS = `
  query GetCategoryGroups {
    categoryGroups {
      id
      name
      type
      order
      categories {
        id
        name
        icon
        order
      }
    }
  }
`;

export const GET_TAGS = `
  query GetHouseholdTransactionTags {
    householdTransactionTags {
      id
      name
      color
      order
    }
  }
`;

export const GET_HOLDINGS = `
  query Web_GetHoldings {
    portfolio {
      aggregateHoldings {
        edges {
          node {
            id
            quantity
            basis
            value
            security {
              id
              name
              ticker
              typeDisplay
              currentPrice
              closingPrice
              oneDayChangePercent
            }
            account {
              id
              displayName
              mask
              logoUrl
            }
          }
        }
      }
    }
  }
`;

export const GET_BUDGETS = `
  query Common_GetJointPlanningData($startDate: Date!, $endDate: Date!) {
    budgetData(startDate: $startDate, endDate: $endDate) {
      id
      startDate
      endDate
      budgetCategories {
        id
        budgetAmount
        currentAmount
        category {
          id
          name
          icon
          group {
            id
            name
            type
          }
        }
      }
      budgetCategoryGroups {
        id
        budgetAmount
        currentAmount
        categoryGroup {
          id
          name
          type
        }
      }
    }
    goals {
      id
      name
      icon
      targetAmount
      currentAmount
      targetDate
      completedAt
      archivedAt
      priority
      plannedContributions {
        id
        amount
        startDate
        frequency
      }
    }
    categoryGroups {
      id
      name
      type
      order
    }
  }
`;

export const GET_CASHFLOW = `
  query Web_GetCashFlowPage($startDate: Date!, $endDate: Date!, $filters: TransactionFilterInput) {
    byCategory: aggregates(
      filters: $filters
      groupBy: ["category"]
    ) {
      groupBy {
        category {
          id
          name
          icon
          group {
            id
            name
            type
          }
        }
      }
      summary {
        sum
        count
      }
    }
    byMerchant: aggregates(
      filters: $filters
      groupBy: ["merchant"]
    ) {
      groupBy {
        merchant {
          id
          name
          logoUrl
        }
      }
      summary {
        sum
        count
      }
    }
    cashflowSummary(startDate: $startDate, endDate: $endDate) {
      sumIncome
      sumExpense
      savings
      savingsRate
    }
  }
`;

export const GET_CASHFLOW_SUMMARY = `
  query GetCashflowSummary($startDate: Date!, $endDate: Date!) {
    cashflowSummary(startDate: $startDate, endDate: $endDate) {
      sumIncome
      sumExpense
      savings
      savingsRate
    }
  }
`;

export const GET_SUBSCRIPTION = `
  query GetSubscriptionDetails {
    subscription {
      id
      paymentSource
      referralCode
      isOnFreeTrial
      hasPremiumEntitlement
    }
  }
`;

export const GET_INSTITUTIONS = `
  query Web_GetInstitutionSettings {
    credentials {
      id
      updateRequired
      disconnectedFromDataProvider
      dataProvider
      institution {
        id
        name
        logo
        primaryColor
        url
      }
    }
    subscription {
      id
      paymentSource
      referralCode
      isOnFreeTrial
      hasPremiumEntitlement
    }
  }
`;

export const GET_RECURRING_TRANSACTIONS = `
  query Web_GetUpcomingRecurringTransactionItems($startDate: Date!, $endDate: Date!) {
    recurringTransactionItems(startDate: $startDate, endDate: $endDate) {
      id
      date
      amount
      isCompleted
      isPast
      stream {
        id
        frequency
        isActive
      }
      merchant {
        id
        name
        logoUrl
      }
      category {
        id
        name
        icon
      }
      account {
        id
        displayName
      }
    }
  }
`;

export const CHECK_ACCOUNTS_REFRESH_STATUS = `
  query ForceRefreshAccountsQuery {
    accounts {
      id
      displayName
      syncDisabled
      credential {
        id
        updateRequired
        disconnectedFromDataProvider
        dataProvider
      }
      hasSyncInProgress
    }
  }
`;

// ============================================================================
// GraphQL Mutations
// ============================================================================

export const CREATE_MANUAL_ACCOUNT = `
  mutation Web_CreateManualAccount($input: CreateManualAccountInput!) {
    createManualAccount(input: $input) {
      account {
        id
        displayName
        currentBalance
        type {
          name
          display
        }
        subtype {
          name
          display
        }
      }
      errors {
        field
        messages
      }
    }
  }
`;

export const UPDATE_ACCOUNT = `
  mutation Common_UpdateAccount($input: UpdateAccountInput!) {
    updateAccount(input: $input) {
      account {
        id
        displayName
        currentBalance
        includeInNetWorth
        hideFromList
        hideTransactionsFromReports
      }
      errors {
        field
        messages
      }
    }
  }
`;

export const DELETE_ACCOUNT = `
  mutation Common_DeleteAccount($id: UUID!) {
    deleteAccount(id: $id) {
      deleted
      errors {
        field
        messages
      }
    }
  }
`;

export const REFRESH_ACCOUNTS = `
  mutation Common_ForceRefreshAccountsMutation {
    forceRefreshAccounts {
      success
      errors {
        field
        messages
      }
    }
  }
`;

export const CREATE_TRANSACTION = `
  mutation Common_CreateTransactionMutation($input: CreateTransactionInput!) {
    createTransaction(input: $input) {
      transaction {
        id
        amount
        date
        merchant {
          id
          name
        }
        category {
          id
          name
        }
        account {
          id
          displayName
        }
      }
      errors {
        field
        messages
      }
    }
  }
`;

export const UPDATE_TRANSACTION = `
  mutation Web_TransactionDrawerUpdateTransaction($input: UpdateTransactionInput!) {
    updateTransaction(input: $input) {
      transaction {
        id
        amount
        date
        notes
        hideFromReports
        needsReview
        merchant {
          id
          name
        }
        category {
          id
          name
        }
        goal {
          id
          name
        }
      }
      errors {
        field
        messages
      }
    }
  }
`;

export const DELETE_TRANSACTION = `
  mutation Common_DeleteTransactionMutation($id: UUID!) {
    deleteTransaction(id: $id) {
      deleted
      errors {
        field
        messages
      }
    }
  }
`;

export const SPLIT_TRANSACTION = `
  mutation Common_SplitTransactionMutation($input: SplitTransactionInput!) {
    splitTransaction(input: $input) {
      transaction {
        id
        amount
        splitTransactions {
          id
          amount
          merchant {
            id
            name
          }
          category {
            id
            name
          }
        }
      }
      errors {
        field
        messages
      }
    }
  }
`;

export const CREATE_CATEGORY = `
  mutation Web_CreateCategory($input: CreateCategoryInput!) {
    createCategory(input: $input) {
      category {
        id
        name
        icon
        order
        group {
          id
          name
          type
        }
      }
      errors {
        field
        messages
      }
    }
  }
`;

export const DELETE_CATEGORY = `
  mutation Web_DeleteCategory($id: UUID!) {
    deleteCategory(id: $id) {
      deleted
      errors {
        field
        messages
      }
    }
  }
`;

export const CREATE_TAG = `
  mutation Common_CreateTransactionTag($input: CreateTransactionTagInput!) {
    createTransactionTag(input: $input) {
      tag {
        id
        name
        color
        order
      }
      errors {
        field
        messages
      }
    }
  }
`;

export const SET_TRANSACTION_TAGS = `
  mutation Web_SetTransactionTags($input: SetTransactionTagsInput!) {
    setTransactionTags(input: $input) {
      transaction {
        id
        tags {
          id
          name
          color
        }
      }
      errors {
        field
        messages
      }
    }
  }
`;

export const UPDATE_BUDGET = `
  mutation Common_UpdateBudgetItem($input: UpdateBudgetItemInput!) {
    updateBudgetItem(input: $input) {
      budgetItem {
        id
        budgetAmount
      }
      errors {
        field
        messages
      }
    }
  }
`;
