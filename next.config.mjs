/** @type {import('next').NextConfig} */
const nextConfig = {
  // Default Server Actions body cap is 1MB, which the receipt/screenshot
  // upload (allowed up to 5MB - see MAX_RECEIPT_BYTES in
  // src/actions/deposits.ts) and the profile picture upload (allowed up
  // to 5MB - see MAX_PROFILE_PIC_BYTES in src/actions/auth.ts) both blow
  // past well before their own size checks ever run. 10mb covers either
  // with headroom for the rest of the form fields.
  //
  // Nested under experimental - Next 16 silently ignores a top-level
  // serverActions key (logged only as a build warning, "Unrecognized
  // key(s)"), which meant this limit was never actually being applied.
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
