export type AppSettingKey =
  | 'void_window_hours'
  | 'near_expiry_days'
  | 'default_credit_limit'
  | 'block_over_limit'
  | 'owner_pin_discount_threshold_pesos'
  | 'owner_pin_discount_threshold_percent'
  | 'biometric_unlock_enabled'
  | 'app_launch_lock_enabled'
  | 'owner_pin_lockout'
  | `owner_pin_action.${string}`;

export interface AppSettingRow {
  key: string;
  value: string;
  updatedAt: number;
}
