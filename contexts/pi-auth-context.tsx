"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { PI_NETWORK_CONFIG, BACKEND_URLS } from "@/lib/system-config";
import { api, setApiAuthToken } from "@/lib/api";

export type LoginDTO = {
  id: string;
  username: string;
  credits_balance: number;
  terms_accepted: boolean;
};

interface PiAuthResult {
  accessToken: string;
  user: {
    uid: string;
    username: string;
  };
}

/** Paiement tel que renvoyé par le SDK (sous-ensemble utile). */
export interface PiSdkPayment {
  identifier: string;
  transaction?: { txid: string } | null;
}

export interface PiPaymentCallbacks {
  onReadyForServerApproval: (paymentId: string) => void;
  onReadyForServerCompletion: (paymentId: string, txid: string) => void;
  onCancel: (paymentId: string) => void;
  onError: (error: Error, payment?: PiSdkPayment) => void;
}

declare global {
  interface Window {
    Pi: {
      init: (config: { version: string; sandbox?: boolean }) => Promise<void>;
      authenticate: (
        scopes: string[],
        onIncompletePaymentFound: (payment: PiSdkPayment) => void
      ) => Promise<PiAuthResult>;
      createPayment: (
        paymentData: {
          amount: number;
          memo: string;
          metadata: Record<string, unknown>;
        },
        callbacks: PiPaymentCallbacks
      ) => void;
    };
  }
}

/** Scopes demandés à l'utilisateur : identité + paiements. */
const PI_SCOPES = ["username", "payments"];

interface PiAuthContextType {
  isAuthenticated: boolean;
  authMessage: string;
  piAccessToken: string | null;
  userData: LoginDTO | null;
  piUsername: string | null;
  /** Identifiant Pi (uid) : identifie la chaîne et le propriétaire des vidéos côté serveur. */
  piUid: string | null;
  reinitialize: () => Promise<void>;
}

const PiAuthContext = createContext<PiAuthContextType | undefined>(undefined);

const loadPiSDK = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    if (!PI_NETWORK_CONFIG.SDK_URL) {
      throw new Error("SDK URL is not set");
    }
    script.src = PI_NETWORK_CONFIG.SDK_URL;
    script.async = true;

    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Pi SDK script"));

    document.head.appendChild(script);
  });
};

/**
 * Un paiement resté en suspens (app fermée en plein paiement, etc.) est signalé par le SDK
 * pendant l'authentification. Le serveur le clôture ou l'annule d'après l'état réel chez Pi.
 */
const handleIncompletePayment = (payment: PiSdkPayment) => {
  fetch("/api/payments/incomplete", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentId: payment.identifier }),
  }).catch((err) => console.error("Incomplete payment recovery failed:", err));
};

export function PiAuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authMessage, setAuthMessage] = useState("Initializing Pi Network...");
  const [piAccessToken, setPiAccessToken] = useState<string | null>(null);
  const [userData, setUserData] = useState<LoginDTO | null>(null);
  const [piUsername, setPiUsername] = useState<string | null>(null);
  const [piUid, setPiUid] = useState<string | null>(null);

  const authenticateAndLogin = async (): Promise<void> => {
    setAuthMessage("Authenticating with Pi Network...");
    const piAuthResult = await window.Pi.authenticate(
      PI_SCOPES,
      handleIncompletePayment
    );

    setAuthMessage("Logging in to backend...");
    // Hors d'App Studio (hébergement externe), ce backend peut refuser la requête : ce n'est pas bloquant,
    // car chaque route de l'application vérifie elle-même le jeton Pi auprès de Pi.
    let loginRes: { data: LoginDTO | null } = { data: null };
    try {
      loginRes = await api.post<LoginDTO>(BACKEND_URLS.LOGIN, {
        pi_auth_token: piAuthResult.accessToken,
      });
    } catch (err) {
      console.warn("Backend App Studio indisponible, connexion Pi conservée:", err);
    }

    if (piAuthResult?.accessToken) {
      setPiAccessToken(piAuthResult.accessToken);
      setApiAuthToken(piAuthResult.accessToken);
    }

    setPiUsername(piAuthResult.user?.username ?? loginRes.data?.username ?? null);
    setPiUid(piAuthResult.user?.uid ?? null);
    setUserData(loginRes.data);
  };

  const initializePiAndAuthenticate = async () => {
    try {
      setAuthMessage("Loading Pi Network SDK...");

      // Only load if not already loaded
      if (typeof window.Pi === "undefined") {
        await loadPiSDK();
      }

      if (typeof window.Pi === "undefined") {
        throw new Error("Pi object not available after script load");
      }

      setAuthMessage("Initializing Pi Network...");
      await window.Pi.init({
        version: "2.0",
        sandbox: PI_NETWORK_CONFIG.SANDBOX,
      });

      await authenticateAndLogin();

      setIsAuthenticated(true);
    } catch (err) {
      console.error("Pi Network initialization failed:", err);
      setAuthMessage(
        "Failed to authenticate or login. Please open this app in Pi Browser, then refresh and try again."
      );
    }
  };

  useEffect(() => {
    initializePiAndAuthenticate();
  }, []);

  const value: PiAuthContextType = {
    isAuthenticated,
    authMessage,
    piAccessToken,
    userData,
    piUsername,
    piUid,
    reinitialize: initializePiAndAuthenticate,
  };

  return (
    <PiAuthContext.Provider value={value}>{children}</PiAuthContext.Provider>
  );
}

/**
 * Hook to access Pi Network authentication state and user data
 *
 * Must be used within a component wrapped by PiAuthProvider.
 */
export function usePiAuth() {
  const context = useContext(PiAuthContext);
  if (context === undefined) {
    throw new Error("usePiAuth must be used within a PiAuthProvider");
  }
  return context;
}
