export type NavLink = { href: string; label: string; title: string };

export const NAV_LINKS: NavLink[] = [
  { href: "/culture", label: "Culture", title: "Culture générale" },
  { href: "/themes", label: "Thèmes", title: "Quiz par thème" },
  { href: "/raisonnement", label: "Raisonnement", title: "Tests de raisonnement" },
  { href: "/qi", label: "QI", title: "Test de QI" },
  { href: "/defi", label: "Défi", title: "Défi du jour" },
  { href: "/classement", label: "Classement", title: "Classement" },
];

export function isNavActive(pathname: string, href: string): boolean {
  if (href === "/culture") return pathname.startsWith("/culture") || pathname.startsWith("/jouer");
  if (href === "/raisonnement") return pathname.startsWith("/raisonnement") || pathname.startsWith("/tests");
  return pathname === href || pathname.startsWith(href + "/");
}
