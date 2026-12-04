/** Tek stilde küçük çizgi ikonlar (24x24, currentColor). */
type Props = { className?: string };

const ortak = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const yildizYolu =
  "M12 3.5 14.5 9l6 .7-4.4 4 1.3 5.8L12 16.6l-5.4 2.9L8 13.7l-4.4-4 6-.7L12 3.5Z";

export function YildizIkonu({ className, dolu }: Props & { dolu?: boolean }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={dolu ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={yildizYolu} />
    </svg>
  );
}

export function OlurIkonu({ className }: Props) {
  return (
    <svg className={className} {...ortak} aria-hidden="true">
      <path d="M4 12.5 9 17 20 6" />
    </svg>
  );
}

export function OlmazIkonu({ className }: Props) {
  return (
    <svg className={className} {...ortak} aria-hidden="true">
      <path d="M5 5l14 14M19 5 5 19" />
    </svg>
  );
}
