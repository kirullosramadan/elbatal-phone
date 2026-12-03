import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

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

function extractImagesArray(body: Record<string, unknown>): string[] {
  const candidates = [
    body.images,
    body.gallery_urls,
    body.additional_images,
    body.image_urls,
  ];
  const result: string[] = [];

  for (const raw of candidates) {
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (typeof item === "string" && item.trim() && !result.includes(item.trim())) {
          result.push(item.trim());
        }
      }
    } else if (typeof raw === "string" && raw.trim()) {
      for (const part of raw.split(/[\n,]+/)) {
        const clean = part.trim();
        if (clean && !result.includes(clean)) {
          result.push(clean);
        }
      }
    }
  }

  return result;
}

export async function GET() {
  try {
    const adminClient = getAdminClient();
    const { data, error } = await adminClient
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ products: data ?? [] }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthenticatedUser(req);
    if (!user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const allowed = await isUserAdmin(user.email);
    if (!allowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    const name = String(body.name ?? body.title ?? "").trim();
    const price = Number(body.price);
    const category = String(body.category ?? "").trim();
    const categoryLabel = String(
      body.category_label ?? body.categoryLabel ?? ""
    ).trim();
    const warranty = String(body.warranty ?? body.warranty_period ?? "").trim();
    const returnPolicy = String(
      body.return_policy ?? body.returnPolicy ?? ""
    ).trim();
    const descriptionText = String(
      body.description ?? body.specs ?? ""
    ).trim();

    const extraImages = extractImagesArray(body);
    const rawMainImage =
      typeof (body.image_url ?? body.imageUrl ?? body.image) === "string"
        ? String(body.image_url ?? body.imageUrl ?? body.image).trim()
        : "";
    const imageUrl = rawMainImage || extraImages[0] || null;
    const allImages = Array.from(
      new Set([...(imageUrl ? [imageUrl] : []), ...extraImages])
    );

    const rawStock = body.stock;
    const parsedStock =
      rawStock !== undefined &&
      rawStock !== null &&
      String(rawStock).trim() !== ""
        ? Number(rawStock)
        : undefined;

    const inStock =
      typeof body.in_stock === "boolean"
        ? body.in_stock
        : typeof parsedStock === "number" && !Number.isNaN(parsedStock)
        ? parsedStock > 0
        : true;

    if (!name || Number.isNaN(price) || price < 0 || !category || !descriptionText) {
      return NextResponse.json(
        { error: "Missing or invalid required product fields" },
        { status: 400 }
      );
    }

    const payload: Record<string, unknown> = {
      name,
      price,
      category,
      warranty,
      return_policy: returnPolicy,
      description: descriptionText,
      specs: descriptionText,
      image_url: imageUrl,
      in_stock: inStock,
    };

    if (allImages.length > 0) {
      payload.images = allImages;
    }

    if (categoryLabel) {
      payload.category_label = categoryLabel;
    }

    if (typeof parsedStock === "number" && !Number.isNaN(parsedStock)) {
      payload.stock = parsedStock;
    }

    const adminClient = getAdminClient();
    let { data, error } = await adminClient
      .from("products")
      .insert(payload)
      .select()
      .single();

    // إذا كان عمود description أو images غير موجود في جدول Supabase بعد، نعيد المحاولة بالحقول الأساسية
    if (error) {
      const fallbackPayload: Record<string, unknown> = {
        name,
        price,
        category,
        warranty,
        return_policy: returnPolicy,
        specs: descriptionText,
        image_url: imageUrl,
        in_stock: inStock,
      };
      if (categoryLabel) fallbackPayload.category_label = categoryLabel;
      if (typeof parsedStock === "number" && !Number.isNaN(parsedStock)) {
        fallbackPayload.stock = parsedStock;
      }

      const retry = await adminClient
        .from("products")
        .insert(fallbackPayload)
        .select()
        .single();

      data = retry.data;
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ id: data.id, product: data }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
