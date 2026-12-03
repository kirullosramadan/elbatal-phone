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

function parseImageField(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw
      .map((entry) => {
        if (typeof entry === "string") return entry.trim();
        if (entry && typeof entry === "object") {
          const obj = entry as Record<string, unknown>;
          const candidate =
            obj.url ?? obj.image_url ?? obj.imageUrl ?? obj.src ?? "";
          return typeof candidate === "string" ? candidate.trim() : "";
        }
        return "";
      })
      .filter(Boolean);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        return parseImageField(JSON.parse(trimmed));
      } catch {
        return [];
      }
    }
    return trimmed
      .split(/[\n,]+/)
      .map((part) => part.trim())
      .filter(Boolean);
  }
  return [];
}

function extractImagesArray(body: Record<string, unknown>): string[] {
  const numberedSlots = [
    body.image1,
    body.image2,
    body.image3,
    body.image4,
    body.image_1,
    body.image_2,
    body.image_3,
    body.image_4,
  ];
  const candidates = [
    numberedSlots,
    body.images,
    body.image_urls,
    body.gallery_urls,
    body.additional_images,
    body.product_images,
  ];
  const result: string[] = [];

  for (const raw of candidates) {
    for (const url of parseImageField(raw)) {
      if (!result.includes(url)) {
        result.push(url);
        if (result.length >= 4) {
          return result;
        }
      }
    }
  }

  return result;
}

function hydrateProductImages(row: Record<string, unknown>) {
  const mainImage =
    typeof row.image_url === "string" && row.image_url.trim()
      ? row.image_url.trim()
      : "";
  const extra = [
    ...parseImageField(row.images),
    ...parseImageField(row.image_urls),
    ...parseImageField(row.gallery_urls),
    ...parseImageField(row.additional_images),
    ...parseImageField(row.product_images),
  ];
  const merged = Array.from(
    new Set([...(mainImage ? [mainImage] : []), ...extra])
  ).slice(0, 4);
  return {
    ...row,
    image_url: mainImage || merged[0] || null,
    images: merged,
    gallery_urls: merged,
  };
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

    const hydrated = (data ?? []).map((item) =>
      hydrateProductImages(item as Record<string, unknown>)
    );

    return NextResponse.json({ products: hydrated }, { status: 200 });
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

    const body = (await req.json()) as Record<string, unknown>;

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
    ).slice(0, 4);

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

    const hydratedProduct = hydrateProductImages(
      (data ?? {}) as Record<string, unknown>
    );

    return NextResponse.json(
      { id: data.id, product: hydratedProduct },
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
    if (!user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const allowed = await isUserAdmin(user.email);
    if (!allowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as Record<string, unknown>;
    const rawId =
      body.id ??
      body.product_id ??
      body.productId ??
      req.nextUrl.searchParams.get("id");
    const productId = rawId !== undefined && rawId !== null ? String(rawId).trim() : "";

    if (!productId) {
      return NextResponse.json(
        { error: "Product id is required for update" },
        { status: 400 }
      );
    }

    const adminClient = getAdminClient();
    const { data: existingRow, error: fetchError } = await adminClient
      .from("products")
      .select("*")
      .eq("id", productId)
      .maybeSingle();

    if (fetchError) {
      return NextResponse.json({ error: fetchError.message }, { status: 500 });
    }

    if (!existingRow) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const existingHydrated = hydrateProductImages(
      existingRow as Record<string, unknown>
    );

    const updatePayload: Record<string, unknown> = {};

    if (body.name !== undefined || body.title !== undefined) {
      const nextName = String(body.name ?? body.title ?? "").trim();
      if (!nextName) {
        return NextResponse.json(
          { error: "Invalid product name" },
          { status: 400 }
        );
      }
      updatePayload.name = nextName;
    }

    if (body.price !== undefined) {
      const nextPrice = Number(body.price);
      if (Number.isNaN(nextPrice) || nextPrice < 0) {
        return NextResponse.json(
          { error: "Invalid product price" },
          { status: 400 }
        );
      }
      updatePayload.price = nextPrice;
    }

    if (body.category !== undefined) {
      const nextCategory = String(body.category ?? "").trim();
      if (!nextCategory) {
        return NextResponse.json(
          { error: "Invalid product category" },
          { status: 400 }
        );
      }
      updatePayload.category = nextCategory;
    }

    if (body.category_label !== undefined || body.categoryLabel !== undefined) {
      const nextCatLabel = String(
        body.category_label ?? body.categoryLabel ?? ""
      ).trim();
      updatePayload.category_label = nextCatLabel || null;
    }

    if (body.warranty !== undefined || body.warranty_period !== undefined) {
      const nextWarranty = String(
        body.warranty ?? body.warranty_period ?? ""
      ).trim();
      updatePayload.warranty = nextWarranty;
      updatePayload.warranty_period = nextWarranty || null;
    }

    if (body.return_policy !== undefined || body.returnPolicy !== undefined) {
      const nextReturn = String(
        body.return_policy ?? body.returnPolicy ?? ""
      ).trim();
      updatePayload.return_policy = nextReturn;
    }

    if (body.description !== undefined || body.specs !== undefined) {
      const nextDesc = String(body.description ?? body.specs ?? "").trim();
      if (!nextDesc) {
        return NextResponse.json(
          { error: "Invalid product description" },
          { status: 400 }
        );
      }
      updatePayload.description = nextDesc;
      updatePayload.specs = nextDesc;
    }

    const hasImageUpdate =
      body.images !== undefined ||
      body.image_urls !== undefined ||
      body.gallery_urls !== undefined ||
      body.additional_images !== undefined ||
      body.product_images !== undefined ||
      body.image_url !== undefined ||
      body.imageUrl !== undefined ||
      body.image !== undefined ||
      body.image1 !== undefined ||
      body.image2 !== undefined ||
      body.image3 !== undefined ||
      body.image4 !== undefined ||
      body.image_1 !== undefined ||
      body.image_2 !== undefined ||
      body.image_3 !== undefined ||
      body.image_4 !== undefined;

    let mergedImagesForResponse = existingHydrated.images;

    if (hasImageUpdate) {
      const extraImages = extractImagesArray(body);
      const rawMainImage =
        typeof (body.image_url ?? body.imageUrl ?? body.image) === "string"
          ? String(body.image_url ?? body.imageUrl ?? body.image).trim()
          : "";
      const primaryImage = rawMainImage || extraImages[0] || null;
      const mergedImages = Array.from(
        new Set([...(primaryImage ? [primaryImage] : []), ...extraImages])
      ).slice(0, 4);

      mergedImagesForResponse = mergedImages;
      updatePayload.image_url = primaryImage;
      updatePayload.images = mergedImages;
    }

    if (body.stock !== undefined) {
      const rawStock = body.stock;
      if (rawStock === null || String(rawStock).trim() === "") {
        updatePayload.stock = null;
      } else {
        const parsedStock = Number(rawStock);
        if (!Number.isNaN(parsedStock)) {
          updatePayload.stock = parsedStock;
          if (body.in_stock === undefined) {
            updatePayload.in_stock = parsedStock > 0;
          }
        }
      }
    }

    if (typeof body.in_stock === "boolean") {
      updatePayload.in_stock = body.in_stock;
    }

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json(
        { error: "No valid fields provided for update" },
        { status: 400 }
      );
    }

    let { data, error } = await adminClient
      .from("products")
      .update(updatePayload)
      .eq("id", productId)
      .select()
      .single();

    if (error) {
      const fallbackUpdate: Record<string, unknown> = { ...updatePayload };
      delete fallbackUpdate.images;
      delete fallbackUpdate.description;
      delete fallbackUpdate.warranty_period;

      const retry = await adminClient
        .from("products")
        .update(fallbackUpdate)
        .eq("id", productId)
        .select()
        .single();

      data = retry.data;
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const hydratedProduct = hydrateProductImages({
      ...((data ?? {}) as Record<string, unknown>),
      images:
        Array.isArray((data as Record<string, unknown> | null)?.images) &&
        ((data as Record<string, unknown>).images as unknown[]).length > 0
          ? (data as Record<string, unknown>).images
          : mergedImagesForResponse,
    });

    return NextResponse.json(
      { id: data.id, product: hydratedProduct },
      { status: 200 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  return PATCH(req);
}
