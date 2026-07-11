import { getSettingsMap } from "./settings.server";

const FLW_PAYMENTS_URL = "https://api.flutterwave.com/v3/payments";
const FLW_VERIFY_URL = "https://api.flutterwave.com/v3/transactions";

export async function getFlutterwaveSecretKey(): Promise<string> {
  const map = await getSettingsMap();
  return (map.flutterwave_secret_key ?? map.stripe_secret_key ?? "").trim();
}

export async function getFlutterwavePublicKey(): Promise<string> {
  const map = await getSettingsMap();
  return (map.flutterwave_public_key ?? map.stripe_publishable_key ?? "").trim();
}

export async function createFlutterwaveCheckout(input: {
  orderNo: string;
  orderId: number;
  total: number;
  currencyCode: string;
  mealTitle: string;
  quantity: number;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  redirectUrl: string;
}) {
  const secret = await getFlutterwaveSecretKey();
  if (!secret) {
    throw new Error("Flutterwave is not configured. Add your secret key in Settings.");
  }

  const email =
    input.customerEmail?.trim() ||
    `order+${input.orderNo.replace(/[^a-zA-Z0-9]/g, "")}@tabletheory.com`;

  const res = await fetch(FLW_PAYMENTS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tx_ref: input.orderNo,
      amount: input.total,
      currency: input.currencyCode.toUpperCase(),
      redirect_url: input.redirectUrl,
      payment_options: "card,mobilemoneyuganda",
      customer: {
        email,
        name: input.customerName || "Guest",
        phonenumber: input.customerPhone || undefined,
      },
      meta: {
        orderNo: input.orderNo,
        orderId: String(input.orderId),
      },
      customizations: {
        title: "Table Theory",
        description: `${input.quantity} × ${input.mealTitle} · ${input.orderNo}`,
      },
    }),
  });

  const json = (await res.json()) as {
    status?: string;
    message?: string;
    data?: { link?: string };
  };

  if (!res.ok || json.status !== "success" || !json.data?.link) {
    throw new Error(json.message || "Flutterwave did not return a checkout link.");
  }

  return { url: json.data.link, txRef: input.orderNo };
}

export async function verifyFlutterwaveTransaction(transactionId: string) {
  const secret = await getFlutterwaveSecretKey();
  if (!secret) throw new Error("Flutterwave is not configured.");

  const res = await fetch(`${FLW_VERIFY_URL}/${encodeURIComponent(transactionId)}/verify`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${secret}`,
      "Content-Type": "application/json",
    },
  });

  const json = (await res.json()) as {
    status?: string;
    message?: string;
    data?: {
      id?: number;
      tx_ref?: string;
      status?: string;
      amount?: number;
      currency?: string;
    };
  };

  if (!res.ok || json.status !== "success" || !json.data) {
    throw new Error(json.message || "Could not verify Flutterwave payment.");
  }

  return json.data;
}
