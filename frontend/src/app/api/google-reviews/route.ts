import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PLACE_ID = process.env.GOOGLE_PLACE_ID || "ChIJC_Vje4xLDDkR4uBORTIZACMZACM";

export async function GET() {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Google Places API is not configured." }, { status: 503 });

  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(PLACE_ID)}`, {
      headers: {
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "id,displayName,rating,userRatingCount,googleMapsUri,reviews",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      // Degrade gracefully: the homepage can still render the Maps link and
      // an explicit availability state while Cloud Console permissions are fixed.
      console.warn("Google Places request unavailable", { status: response.status, error: payload?.error?.status || "unknown" });
      return NextResponse.json({
        status: "temporarily_unavailable",
        message: "Live Google reviews are temporarily unavailable. Please view them on Google Maps.",
        mapsUrl: `https://www.google.com/maps/place/?q=place_id=${encodeURIComponent(PLACE_ID)}`,
        reviews: [],
      }, { status: 200, headers: { "Cache-Control": "no-store, max-age=0" } });
    }
    const reviews = Array.isArray(payload?.reviews) ? payload.reviews.map((review: any) => ({
      author: review?.authorAttribution?.displayName || "Google Maps user",
      authorUrl: review?.authorAttribution?.uri || undefined,
      photoUrl: review?.authorAttribution?.photoUri || undefined,
      rating: Number(review?.rating) || 0,
      text: review?.text?.text || review?.originalText?.text || "",
      published: review?.relativePublishTimeDescription || (review?.publishTime ? new Date(review.publishTime).toLocaleDateString("en-IN") : ""),
      mapsUrl: review?.googleMapsUri || payload?.googleMapsUri || undefined,
    })) : [];
    return NextResponse.json({
      rating: typeof payload?.rating === "number" ? payload.rating : undefined,
      totalRatings: typeof payload?.userRatingCount === "number" ? payload.userRatingCount : undefined,
      mapsUrl: payload?.googleMapsUri || undefined,
      reviews,
    }, { headers: { "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600" } });
  } catch {
    return NextResponse.json({ error: "Could not connect to Google Places." }, { status: 502 });
  }
}
