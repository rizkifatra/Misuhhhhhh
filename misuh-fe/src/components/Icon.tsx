/* eslint-disable @next/next/no-img-element */
// Icons are the exact SVGs exported from the Figma file (public/icons). Decorative: the control carries the name.
export function Icon({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) {
  return <img src={`/icons/${name}.svg`} width={size} height={size} alt="" aria-hidden="true" className={`shrink-0 ${className}`} draggable={false} />;
}

export function Avatar({ self = false }: { self?: boolean }) {
  return <Icon name={self ? "avatar-self" : "avatar"} />;
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <img src="/icons/logo.svg" width={51} height={12} alt="MISUH!" className={className} draggable={false} />
  );
}
