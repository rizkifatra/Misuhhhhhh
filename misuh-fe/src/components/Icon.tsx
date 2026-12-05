/* eslint-disable @next/next/no-img-element */
// Icons are the exact SVGs exported from the Figma file (public/icons). Decorative: the control carries the name.
export function Icon({ name, size = 20, className = "" }: { name: string; size?: number; className?: string }) {
  return <img src={`/icons/${name}.svg`} width={size} height={size} alt="" aria-hidden="true" className={`shrink-0 ${className}`} draggable={false} />;
}

// Dummy avatars (public/avatars) until real avatar_key assets exist. The username picks one,
// so the same user always gets the same picture. Decorative: the username is shown next to it.
const AVATAR_COUNT = 6;
export function Avatar({ seed = "" }: { seed?: string }) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const n = (h % AVATAR_COUNT) + 1;
  return <img src={`/avatars/avatar-${n}.svg`} width={20} height={20} alt="" aria-hidden="true" className="avatar shrink-0" draggable={false} />;
}

export function Logo({ className = "", ...rest }: { className?: string; "data-brand-logo"?: string }) {
  return (
    <img src="/icons/logo.svg" width={51} height={12} alt="MISUH!" className={className} draggable={false} {...rest} />
  );
}
