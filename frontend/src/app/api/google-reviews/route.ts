import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;

  if (!apiKey || !placeId) {
    return NextResponse.json(
      { reviews: [], configured: false, message: "Google Places credentials are not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const response = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      {
        headers: {
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": "displayName,rating,userRatingCount,reviews",
        },
        next: { revalidate: 3600 },
      },
    );

    if (!response.ok) {
      return NextResponse.json(
        { reviews: [], configured: true, message: "Google Places API request failed." },
        { status: 502, headers: { "Cache-Control": "no-store" } },
      );
    }

    const place = await response.json();
    const reviews = Array.isArray(place.reviews)
      ? place.reviews.slice(0, 5).map((review: any) => ({
          name: review.authorAttribution?.displayName ?? "Google reviewer",
          photoUri: review.authorAttribution?.photoUri ?? null,
          uri: review.authorAttribution?.uri ?? null,
          rating: review.rating ?? null,
          text: review.text?.text ?? "",
          relativeTime: review.relativePublishTimeDescription ?? "",
          publishTime: review.publishTime ?? null,
        }))
      : [];

    return NextResponse.json(
      {
        configured: true,
        placeName: place.displayName?.text ?? "",
        rating: place.rating ?? null,
        reviewCount: place.userRatingCount ?? null,
        reviews,
        attribution: "Google Maps",
      },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
    );
  } catch {
    return NextResponse.json(
      { reviews: [], configured: true, message: "Unable to load Google reviews right now." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
