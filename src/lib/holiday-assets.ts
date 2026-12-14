/**
 * Christmas visuals made with Higgsfield from Cathy's real product photos.
 * Served from Higgsfield's CDN for review; swap each URL for a compressed copy
 * in /public/holiday once Divine approves them.
 */
const CDN = "https://d8j0ntlcm91z4.cloudfront.net/user_37ZG61E62iSthQU3O3WpSBmK7JU";

export const HOLIDAY = {
  /** Wide promo photo of the treats; also the hero video's poster. */
  promo: `${CDN}/hf_20261214_104534_ad74928c-c06a-4e6b-9d97-1a361a4698e3.png`,
  /** Treats banner, deep green with the products on the right and room for text on the left. */
  banner: `${CDN}/hf_20261214_104529_a11021f4-8ee1-49eb-afbf-261b90fe4fa4.png`,
  /** Garland on a transparent background, edge to edge. */
  garland: `${CDN}/hf_20261214_104533_85e94f2f-80a8-49c5-866c-5c24b5c9d2e5.png`,
  /** Round wreath on a transparent background. */
  wreath: `${CDN}/hf_20261214_104532_e9d30e4b-69ba-4979-835f-e97635b29126.png`,
  /** Slow looping hero video of the treats. */
  video: `${CDN}/hf_20261214_104720_19608b2a-1379-4b48-ad62-abd9fa523850.mp4`,
};

/** Last day the Christmas homepage shows (treat orders close on the 23rd). */
export const HOLIDAY_HOME_UNTIL = "2026-12-23";
