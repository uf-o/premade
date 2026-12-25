export interface CertiPayUser {
  id: string;
  displayName: string;
  username: string;
  avatarUrl: string;
  createdAt: string;
}

export interface IdentityChallenge {
  success: true;
  question: { id: string; text: string };
}

export interface IdentityResult {
  success: true;
  user: CertiPayUser;
}

export interface WalletBalance {
  currency: string;
  available: string;
  reserved: string;
  updatedAt?: string;
}

export interface WalletSnapshot {
  userId: string;
  balances: WalletBalance[];
}

export interface PaymentRequest {
  /** Identifiant stable et unique par opération. Réutiliser la même clé en cas de retry. */
  idempotencyKey: string;
  amount: string;
  currency: string;
  merchantId: string;
  description?: string;
}

export interface PaymentResult {
  transactionId: string;
  status: "accepted" | "pending" | "completed" | "rejected";
  amount: string;
  currency: string;
  createdAt: string;
}

export interface CertiPayErrorBody {
  success?: false;
  error?: string;
  code?: string;
}
