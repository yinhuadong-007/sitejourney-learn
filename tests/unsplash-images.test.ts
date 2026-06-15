import assert from "node:assert/strict";
import { resolveUnsplashImagePlanSync } from "../src/lib/website-builder/unsplash-images";

void (async () => {
  const plan = resolveUnsplashImagePlanSync({
    title: "Atlas AI",
    description: "An AI workspace for product teams that needs a polished landing page",
    websiteType: "Landing page",
    styleChoice: "Strong & Bold",
    customColors: "",
    photoAssetUrls: [],
  });

  assert(plan.themes.includes("workspace") || plan.themes.includes("collaboration"));
  assert(plan.backgroundImage);
  assert(plan.heroImage);
  assert(plan.previewImage);
  assert(plan.galleryImages.length >= 2);
  assert(plan.photos.length >= 4);
  assert(plan.backgroundImage?.url.includes("images.unsplash.com/photo-"));
  assert(plan.heroImage?.url.includes("images.unsplash.com/photo-"));
  assert(plan.previewImage?.url.includes("images.unsplash.com/photo-"));

  const medicalPlan = resolveUnsplashImagePlanSync({
    title: "Wellness Clinic",
    description: "A healthcare website for appointments and patient care",
    websiteType: "Multi-Page",
    styleChoice: "Elegant & Refined",
    customColors: "",
    photoAssetUrls: [],
  });

  assert(medicalPlan.themes.includes("medical"));
  assert(medicalPlan.photos.some((photo) => photo.alt.toLowerCase().includes("healthcare") || photo.alt.toLowerCase().includes("doctor")));
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
