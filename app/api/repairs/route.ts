import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { sendWhatsAppMessage } from "@/lib/whatsapp";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

function getAdminClient() {
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function getAuthenticatedUser(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await anonClient.auth.getUser(token);
    if (!error && data.user) {
      return data.user;
    }
  }

  const cookieStore = await cookies();
  const ssrClient = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // تجاهل خطأ التعديل في سياقات القراءة فقط
        }
      },
    },
  });

  const { data, error } = await ssrClient.auth.getUser();
  if (!error && data.user) {
    return data.user;
  }

  return null;
}

function isListedInEnvAdmins(email: string): boolean {
  const raw = process.env.ADMIN_EMAILS ?? "";
  if (!raw.trim()) return false;
  const list = raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

async function isUserAdmin(email?: string | null): Promise<boolean> {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();

  if (isListedInEnvAdmins(normalized)) {
    return true;
  }

  const adminClient = getAdminClient();
  const { data, error } = await adminClient
    .from("admin_users")
    .select("email")
    .ilike("email", normalized)
    .maybeSingle();

  return !error && Boolean(data);
}

function generateTrackingCode(): string {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `REP-${randomDigits}`;
}

export async function GET(req: NextRequest) {
  try {
    const adminClient = getAdminClient();
    const code = req.nextUrl.searchParams.get("code")?.trim();

    if (code) {
      const { data, error } = await adminClient
        .from("repairs")
        .select("*")
        .ilike("tracking_code", code)
        .maybeSingle();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      if (!data) {
        return NextResponse.json({ error: "Repair request not found" }, { status: 404 });
      }

      return NextResponse.json({ repair: data }, { status: 200 });
    }

    const user = await getAuthenticatedUser(req);
    const allowed = await isUserAdmin(user?.email);
    if (!allowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await adminClient
      .from("repairs")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ repairs: data ?? [] }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const deviceModel = String(
      body.device_model ??
        body.deviceModel ??
        body.model ??
        body.device ??
        body.deviceName ??
        body.device_name ??
        ""
    ).trim();

    const issue = String(
      body.issue ??
        body.problem ??
        body.description ??
        body.fault ??
        body.fault_description ??
        body.faultDescription ??
        body.issue_description ??
        body.issueDescription ??
        ""
    ).trim();

    const phone = String(
      body.phone ??
        body.customer_phone ??
        body.customerPhone ??
        body.mobile ??
        body.tel ??
        ""
    ).trim();

    const customerName = String(
      body.customer_name ?? body.customerName ?? body.name ?? ""
    ).trim();

    const notes = String(body.notes ?? "").trim();

    if (!deviceModel || !issue || !phone) {
      return NextResponse.json(
        { error: "Missing required repair fields (device_model, issue, phone)" },
        { status: 400 }
      );
    }

    const trackingCode =
      String(body.tracking_code ?? "").trim() || generateTrackingCode();

    const payload: Record<string, unknown> = {
      tracking_code: trackingCode,
      device_model: deviceModel,
      issue,
      phone,
      customer_name: customerName || null,
      notes: notes || null,
      status: "قيد المراجعة",
    };

    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from("repairs")
      .insert(payload)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const storePhone = process.env.STORE_WHATSAPP_NUMBER || "201070022015";
    const summaryText = [
      "طلب صيانة جديد - البطل فون",
      `كود المتابعة: ${data.tracking_code}`,
      `الموديل: ${data.device_model}`,
      `العطل: ${data.issue}`,
      `هاتف العميل: ${data.phone}`,
    ].join("\n");

    await sendWhatsAppMessage(storePhone, summaryText);

    return NextResponse.json(
      {
        id: data.id,
        tracking_code: data.tracking_code,
        repair: data,
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    const allowed = await isUserAdmin(user?.email);
    if (!allowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const id = String(body.id ?? "").trim();
    const status = String(body.status ?? "").trim();

    if (!id || !status) {
      return NextResponse.json(
        { error: "Missing id or status" },
        { status: 400 }
      );
    }

    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from("repairs")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ repair: data }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
