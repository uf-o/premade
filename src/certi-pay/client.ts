import type {
  CertiPayErrorBody,
  CertiPayUser,
  IdentityChallenge,
  IdentityResult,
  PaymentRequest,
  PaymentResult,
  WalletSnapshot,
} from "./types.js";

export interface CertiPayClientOptions {
  /** URL racine de l'API Certi-Pay, sans slash final. */
  baseUrl: string;
  /** Secret partagé serveur-à-serveur. Ne jamais le placer dans le code navigateur. */
  sharedSecret: string;
  /** Identifiant technique de cette application, par ex. "premade". */
  appId: string;
  fetchImpl?: typeof fetch;
}

export class CertiPayApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
  ) {
    super(message);
    this.name = "CertiPayApiError";
  }
}

/**
 * Client Certi-Pay prévu exclusivement pour un environnement serveur.
 * Il ne stocke aucun PIN, réponse secrète, jeton ou solde dans le navigateur.
 */
export class CertiPayClient {
  private readonly baseUrl: string;
  private readonly secret: string;
  private readonly appId: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: CertiPayClientOptions) {
    if (typeof window !== "undefined") {
      throw new Error("CertiPayClient est réservé au serveur. Ne l'importez pas dans un composant client.");
    }
    if (!options.baseUrl || !options.sharedSecret || !options.appId) {
      throw new Error("Configuration Certi-Pay incomplète.");
    }
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.secret = options.sharedSecret;
    this.appId = options.appId;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  private async request<T>(
    path: string,
    body?: unknown,
    extraHeaders: Record<string, string> = {},
  ): Promise<T> {
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
        "x-certi-ecosystem-secret": this.secret,
        "x-certi-ecosystem-app": this.appId,
        ...extraHeaders,
      },
      body: JSON.stringify(body ?? {}),
      cache: "no-store",
    });

    const payload = await response.json().catch(() => ({})) as T & CertiPayErrorBody;
    if (!response.ok) {
      throw new CertiPayApiError(
        payload.error || `Erreur API Certi-Pay (${response.status}).`,
        response.status,
        payload.code,
      );
    }
    return payload;
  }

  identity = {
    /** Étape 1 : vérifie le PIN et récupère la question secrète du compte. */
    challenge: (pin: string) =>
      this.request<IdentityChallenge>("/api/ecosystem/identity/challenge", { pin }),

    /** Création d'une identité partagée dans Certi-Pay. */
    register: (input: {
      pin: string;
      displayName: string;
      secretQuestionId: string;
      secretAnswer: string;
    }) =>
      this.request<IdentityResult>("/api/ecosystem/identity/register", input),

    /** Étape 2 : authentification avec PIN, identifiant de question et réponse. */
    login: (input: {
      pin: string;
      secretQuestionId: string;
      secretAnswer: string;
    }) =>
      this.request<IdentityResult>("/api/ecosystem/identity/login", input),
  };

  /**
   * Contrats wallet prévus. Ces routes doivent d'abord être implémentées et
   * déployées dans Certi-Pay : elles ne sont pas déclarées opérationnelles ici.
   */
  wallet = {
    getBalance: (userId: string) =>
      this.request<WalletSnapshot>("/api/ecosystem/wallet/balance", { userId }),
  };

  /**
   * Le débit devra être atomique et idempotent côté Certi-Pay.
   * Ne pas activer en production avant implémentation de la route distante.
   */
  payments = {
    create: (input: PaymentRequest) =>
      this.request<PaymentResult>(
        "/api/ecosystem/payments",
        input,
        { "idempotency-key": input.idempotencyKey },
      ),
  };

  /** Profil public associé à un identifiant Certi-Pay. Route distante à implémenter. */
  profiles = {
    get: (userId: string) =>
      this.request<{ user: CertiPayUser }>("/api/ecosystem/identity/profile", { userId }),
  };
}
