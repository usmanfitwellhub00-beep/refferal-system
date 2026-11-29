import type { SVGProps } from "react";

interface WhatsAppIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

// The official WhatsApp "glyph" (speech bubble + handset), sourced from
// Meta's WhatsApp Brand Resource Center (Digital RGB / Glyph / SVG,
// viewBox 0 0 720 720) - a drop-in replacement for a generic lucide icon
// wherever this app points at WhatsApp specifically (the "Send WhatsApp"
// button in src/app/dashboard/approved-users/page.tsx, the WhatsApp row
// in src/app/admin/profile/page.tsx). Single currentColor fill so it
// inherits whatever text color wraps it, same size/className calling
// convention as the lucide-react icons it sits next to.
export function WhatsAppIcon({ size = 24, ...props }: WhatsAppIconProps) {
  return (
    <svg
      viewBox="0 0 720 720"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <path d="M360,0C161.18,0,0,161.18,0,360c0,65.41,17.45,126.75,47.94,179.61L0,720l187.02-44.21c51.34,28.18,110.28,44.21,172.98,44.21,198.82,0,360-161.18,360-360S558.82,0,360,0ZM360,655.52c-60.17,0-116.13-17.98-162.82-48.87l-110.49,28.14,30.99-105.61c-33.53-47.93-53.2-106.26-53.2-169.19,0-163.21,132.31-295.52,295.52-295.52s295.52,132.31,295.52,295.52-132.31,295.52-295.52,295.52Z" />
      <path d="M444.35,407.52l87.1,41.06c4,1.88,6.56,5.94,6.2,10.34-.94,11.46-5.54,34.43-26.13,55.02-58.12,58.12-162.49-7.64-166.74-10.18-25.67-13.79-50.06-32.24-73.19-55.36s-41.58-47.52-55.37-73.19c-2.55-4.24-68.31-108.61-10.18-166.74,20.59-20.59,43.56-25.19,55.02-26.13,4.41-.36,8.46,2.2,10.34,6.2l41.07,87.1c1.94,4.12,1.09,9.02-2.13,12.24l-30.61,30.61c-6.62,6.62-8.56,16.93-4,25.11,11.17,20.03,26.19,39.32,43.59,57.07,17.75,17.4,37.04,32.43,57.07,43.59,8.18,4.56,18.48,2.62,25.11-4l30.61-30.61c3.22-3.22,8.12-4.08,12.24-2.13Z" />
    </svg>
  );
}
