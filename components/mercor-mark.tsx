import { cn } from "@/lib/utils"

/**
 * The Mercor mark.
 *
 * The one place colour enters the system: everything else on the page is
 * monochrome, so the brand gradient is what the eye finds first. It is a fixed
 * brand asset, not a token — it must not swap with the theme, and it reads on
 * both grounds as-is.
 *
 * Gradient ids are static rather than useId()-generated, which keeps this a
 * server component — useId would force "use client" and ship ~4KB of path data
 * to the browser for a logo that never changes. SVG gradient ids are
 * document-global, so two instances on one page duplicate them; harmless here
 * because every instance defines an identical gradient, but worth knowing if
 * these ever become themable.
 *
 * Source of truth is `public/assets/mercor-mark.svg`; this file is generated
 * from it. Inlined rather than served through <img> so it can be sized and
 * positioned with the rest of the layout.
 */
export function MercorMark({ className }: { className?: string }) {
  return (
    <svg
      role="img"
      aria-label="Mercor"
      viewBox="0 0 120 104"
      fill="none"
      className={cn("h-5 w-auto", className)}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M94.2837 48.1486L93.7391 91.6275C93.7391 91.6275 93.2227 95.5303 97.1047 96.9839C100.987 98.4375 115.271 103.801 115.271 103.801C115.271 103.801 117.007 104.019 118.584 102.306C120.154 100.595 119.947 98.9821 119.947 96.9804V30.6328C119.947 30.6328 121.953 5.46065 101.299 0.402622C101.299 0.402622 90.0258 -2.30679 81.3096 6.33141C84.7736 8.09027 88.1076 11.1709 90.4438 16.4093C95.2955 27.2747 94.2802 48.1521 94.2802 48.1521H94.2837V48.1486ZM81.1621 6.47711C81.0813 6.56037 81.0005 6.64016 80.9197 6.72342C81.0005 6.64016 81.0813 6.5569 81.1621 6.47711Z"
        fill="url(#mercor-mark-0)"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M0.0754898 95.9655C0.0754898 95.9655 -0.946836 103.514 4.7269 103.622L22.6966 96.2118C22.6966 96.2118 26.3573 95.0392 26.1571 91.3619C25.9568 87.6811 24.9169 47.6367 24.9169 47.6367C24.9169 47.6367 17.188 11.6997 4.95876 8.78906C2.69278 11.9564 1.48426 15.4013 0.837843 17.9823C0.187911 20.5738 0.0719767 22.0031 0.0473847 24.5841C-0.0720623 37.8294 0.0719767 95.9655 0.0719767 95.9655H0.0754898Z"
        fill="url(#mercor-mark-1)"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M24.9167 47.6368C24.9167 47.6368 37.6062 76.5349 43.6418 80.906C43.6418 80.906 57.0971 68.6426 60.0552 55.2169L45.7672 20.515C45.7672 20.515 37.4973 -1.58701 19.7453 0.373067C12.4239 1.18138 7.83576 4.76155 4.9585 8.78577C17.1878 11.6964 24.9167 47.6334 24.9167 47.6334V47.6368Z"
        fill="url(#mercor-mark-2)"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M43.6426 80.9011C49.6817 85.2722 57.249 89.2479 67.6338 85.6712C78.0187 82.0945 81.7216 74.1432 82.9301 71.6801C84.1386 69.217 94.2811 48.1488 94.2811 48.1488C94.2811 48.1488 95.2964 27.2749 90.4447 16.406C88.105 11.1676 84.7745 8.08699 81.3105 6.32812C80.7836 6.85197 80.2636 7.41397 79.7542 8.02454C79.7542 8.02454 77.5234 10.6368 75.8265 15.1502C74.1297 19.6601 60.056 55.212 60.056 55.212C57.0979 68.6376 43.6426 80.9011 43.6426 80.9011Z"
        fill="url(#mercor-mark-3)"
      />
      <defs>
        <linearGradient
          id="mercor-mark-0"
          x1="127.587"
          y1="72.0646"
          x2="72.1821"
          y2="22.2057"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#5A4AFC" />
          <stop offset="1" stopColor="#8C8FFF" />
        </linearGradient>
        <linearGradient
          id="mercor-mark-1"
          x1="19.7526"
          y1="8.81647"
          x2="7.38674"
          y2="101.136"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#5A4AFC" />
          <stop offset="1" stopColor="#8C8FFF" />
        </linearGradient>
        <linearGradient
          id="mercor-mark-2"
          x1="56.3488"
          y1="62.949"
          x2="11.2935"
          y2="8.48906"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#5A4AFC" />
          <stop offset="1" stopColor="#8C8FFF" />
        </linearGradient>
        <linearGradient
          id="mercor-mark-3"
          x1="95.1344"
          y1="23.9355"
          x2="51.335"
          y2="78.2194"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#5A4AFC" />
          <stop offset="1" stopColor="#8C8FFF" />
        </linearGradient>
      </defs>
    </svg>
  )
}
