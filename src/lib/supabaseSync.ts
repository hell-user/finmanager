import { getSupabaseClient, isSupabaseConfigured } from './supabase';
import { LocalFinanceDB } from './db';

// Helper to check if a string is a valid UUID
const isValidUUID = (str: string): boolean => {
  const s = str.toLowerCase();
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s);
};

export interface SyncStats {
  incomes: number;
  onlineTransactions: number;
  offlineExpenses: number;
  budgets: number;
  goals: number;
  categories: number;
  notifications: number;
}

export async function pushLocalDataToSupabase(userId: string): Promise<{ success: boolean; stats: SyncStats; error?: string }> {
  const stats: SyncStats = {
    incomes: 0,
    onlineTransactions: 0,
    offlineExpenses: 0,
    budgets: 0,
    goals: 0,
    categories: 0,
    notifications: 0
  };

  if (!isSupabaseConfigured()) {
    return { success: false, stats, error: "Supabase parameters not configured. Provide VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your hosting variables environment." };
  }

  const supabase = getSupabaseClient();
  if (!supabase) {
    return { success: false, stats, error: "Could not initialize Supabase connection." };
  }

  try {
    // 1. User profile sync
    const userProfile = LocalFinanceDB.getLoggedInUser();
    let supabaseUserId = userId;

    if (userProfile) {
      // Create session profile row
      const validProfileId = isValidUUID(userId) ? userId : undefined;
      
      // If we don't have a valid UUID for the profile (since it's mock), we let auth or user handle it,
      // but if the logged-in user is authenticated with Supabase, we prioritize their real Supabase Auth ID.
      const { data: { user } } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
      if (user) {
        supabaseUserId = user.id;
      }
    }

    // A helper to clean objects (remove 'id' if it's not a valid UUID format, map camelCase to snake_case)
    const prepareRow = (item: any, customClean?: (row: any) => void) => {
      const row = { ...item };
      
      // Omit non-UUID ids so Supabase generates its own primary key
      if (row.id && !isValidUUID(row.id)) {
        delete row.id;
      }
      
      // Map userId
      if (row.userId) {
        row.user_id = supabaseUserId;
        delete row.userId;
      }

      if (customClean) {
        customClean(row);
      }

      return row;
    };

    // --- A. Sync Incomes ---
    const localIncomes = LocalFinanceDB.getIncomes(userId);
    if (localIncomes.length > 0) {
      const rows = localIncomes.map(item => prepareRow(item));
      // Delete existing to allow clean overwrite or simply insert
      const { error } = await supabase.from('incomes').insert(rows);
      if (error) console.warn("Supabase incomes sync warning:", error);
      else stats.incomes = rows.length;
    }

    // --- B. Sync Online Transactions ---
    const localOnline = LocalFinanceDB.getOnlineTransactions(userId);
    if (localOnline.length > 0) {
      const rows = localOnline.map(item => prepareRow(item, (row) => {
        row.merchant_name = row.merchantName;
        row.payment_method = row.paymentMethod;
        row.date_time = row.dateTime;
        delete row.merchantName;
        delete row.paymentMethod;
        delete row.dateTime;
      }));
      const { error } = await supabase.from('online_transactions').insert(rows);
      if (error) console.warn("Supabase online_transactions sync warning:", error);
      else stats.onlineTransactions = rows.length;
    }

    // --- C. Sync Offline Cash Expenses ---
    const localOffline = LocalFinanceDB.getOfflineExpenses(userId);
    if (localOffline.length > 0) {
      const rows = localOffline.map(item => prepareRow(item, (row) => {
        row.place_name = row.placeName;
        delete row.placeName;
      }));
      const { error } = await supabase.from('offline_expenses').insert(rows);
      if (error) console.warn("Supabase offline_expenses sync warning:", error);
      else stats.offlineExpenses = rows.length;
    }

    // --- D. Sync Budgets ---
    const localBudgets = LocalFinanceDB.getBudgets(userId);
    if (localBudgets.length > 0) {
      const rows = localBudgets.map(item => prepareRow(item, (row) => {
        row.limit_amount = row.limitAmount;
        row.category_limits = row.categoryLimits;
        delete row.limitAmount;
        delete row.categoryLimits;
      }));
      for (const row of rows) {
        // Budget month must be unique per user
        const { error } = await supabase.from('budgets').upsert(row, { onConflict: 'user_id,month' });
        if (error) console.warn("Supabase budgets sync warning:", error);
        else stats.budgets++;
      }
    }

    // --- E. Sync Savings Goals ---
    const localGoals = LocalFinanceDB.getSavingsGoals(userId);
    if (localGoals.length > 0) {
      const rows = localGoals.map(item => prepareRow(item, (row) => {
        row.target_amount = row.targetAmount;
        row.current_amount = row.currentAmount;
        delete row.targetAmount;
        delete row.currentAmount;
      }));
      const { error } = await supabase.from('savings_goals').insert(rows);
      if (error) console.warn("Supabase savings_goals alignment warning:", error);
      else stats.goals = rows.length;
    }

    // --- F. Sync Categories ---
    const localCategories = LocalFinanceDB.getCategories(userId).filter(c => c.isCustom);
    if (localCategories.length > 0) {
      const rows = localCategories.map(item => prepareRow(item, (row) => {
        row.icon_name = row.iconName;
        row.is_custom = row.isCustom;
        delete row.iconName;
        delete row.isCustom;
      }));
      const { error } = await supabase.from('categories').insert(rows);
      if (error) console.warn("Supabase categories sync warning:", error);
      else stats.categories = rows.length;
    }

    // --- G. Sync Notifications ---
    const localNotifications = LocalFinanceDB.getNotifications(userId);
    if (localNotifications.length > 0) {
      const rows = localNotifications.map(item => prepareRow(item, (row) => {
        row.is_read = row.isRead;
        row.date_time = row.dateTime;
        delete row.isRead;
        delete row.dateTime;
      }));
      const { error } = await supabase.from('notifications').insert(rows);
      if (error) console.warn("Supabase notifications sync warning:", error);
      else stats.notifications = rows.length;
    }

    return {
      success: true,
      stats
    };

  } catch (err: any) {
    console.error("General error during Supabase remote sync:", err);
    return {
      success: false,
      stats,
      error: err.message || "Failed during backup pipeline."
    };
  }
}
