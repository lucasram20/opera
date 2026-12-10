import type { SVGProps } from "react";

/** Minimalist monochrome silhouette of the Opera cat mark for icon-sized surfaces. */
export function T3Wordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        fill="currentColor"
        d="M23 94C24 67 28 38 38 18C41 11 45 8 48 8C51 8 53 13 55 18C61 18 67 18 72 18C75 13 78 9 81 9C84 9 87 14 88 22C91 31 92 41 88 49C85 55 83 62 83 72L83 94ZM56 30C56 36 62 39 69 39C75 39 79 36 80 30ZM84 30C84 35 88 38 93 38C96 38 98 35 98 30Z"
      />
    </svg>
  );
}
