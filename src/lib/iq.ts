// Échelle de QI ludique : 15 bonnes réponses = 215 (Einstein), 0 = 70.
// Le QI estimé est une approximation de jeu, pas un diagnostic psychométrique.

export type IqFigure = { iq: number; name: string; role: string; emoji: string };

export const IQ_FIGURES: IqFigure[] = [
  { iq: 110, name: "Ada Lovelace", role: "pionnière de l'informatique", emoji: "💻" },
  { iq: 120, name: "Wolfgang Amadeus Mozart", role: "compositeur prodige", emoji: "🎼" },
  { iq: 130, name: "Marie Curie", role: "double prix Nobel", emoji: "🧪" },
  { iq: 140, name: "Bill Gates", role: "cofondateur de Microsoft", emoji: "🪟" },
  { iq: 150, name: "Stephen Hawking", role: "physicien théoricien", emoji: "🌌" },
  { iq: 160, name: "Isaac Newton", role: "père de la gravitation", emoji: "🍎" },
  { iq: 170, name: "Galilée", role: "astronome et physicien", emoji: "🔭" },
  { iq: 185, name: "Nikola Tesla", role: "inventeur du courant alternatif", emoji: "⚡" },
  { iq: 200, name: "Léonard de Vinci", role: "artiste et savant de la Renaissance", emoji: "🎨" },
  { iq: 215, name: "Albert Einstein", role: "théoricien de la relativité", emoji: "🧠" },
];

export const IQ_MIN = 70;
export const IQ_MAX = 215;

export function computeIq(percent: number): number {
  const p = Math.max(0, Math.min(1, percent / 100));
  return Math.round(IQ_MIN + Math.pow(p, 1.4) * (IQ_MAX - IQ_MIN));
}

export function iqPosition(iq: number): number {
  return Math.max(0, Math.min(100, ((iq - IQ_MIN) / (IQ_MAX - IQ_MIN)) * 100));
}

export type IqTone = "teal" | "gold" | "accent" | "neutral";

export function iqBand(iq: number): { label: string; tone: IqTone; color: string } {
  if (iq >= 200) return { label: "Légende", tone: "teal", color: "text-teal" };
  if (iq >= 140) return { label: "Génie", tone: "teal", color: "text-teal" };
  if (iq >= 120) return { label: "Très brillant", tone: "gold", color: "text-gold-dark" };
  if (iq >= 100) return { label: "Au-dessus de la moyenne", tone: "gold", color: "text-gold-dark" };
  if (iq >= 90) return { label: "Dans la moyenne", tone: "neutral", color: "text-ink" };
  return { label: "À entraîner", tone: "accent", color: "text-accent" };
}

export type IqComparison = {
  kind: "equal" | "near" | "above" | "average" | "encourage";
  figure: IqFigure | null;
  message: string;
};

export function compareIq(iq: number): IqComparison {
  if (iq < 90) {
    return {
      kind: "encourage",
      figure: null,
      message:
        "Pas de panique : le QI n'est pas figé, il se muscle avec l'entraînement. La moyenne mondiale est de 100. Refais le test après quelques parties : ton score va monter.",
    };
  }
  if (iq < 110) {
    return {
      kind: "average",
      figure: null,
      message:
        "Tu es dans la moyenne mondiale (100). Un bon socle : continue à jouer pour grimper vers les grands noms.",
    };
  }
  let best = IQ_FIGURES[0];
  for (const f of IQ_FIGURES) {
    if (Math.abs(f.iq - iq) < Math.abs(best.iq - iq)) best = f;
  }
  if (best.iq === iq) {
    return {
      kind: "equal",
      figure: best,
      message: `Félicitations ! Ton QI est égal à celui de ${best.name} (${best.iq}).`,
    };
  }
  if (best.iq < iq) {
    return {
      kind: "above",
      figure: best,
      message: `Félicitations ! Ton QI dépasse celui de ${best.name} (${best.iq}). Tu frappes à la porte du niveau suivant.`,
    };
  }
  return {
    kind: "near",
    figure: best,
    message: `Ton QI est proche de celui de ${best.name} (${best.iq}). Encore un petit effort pour l'égaler !`,
  };
}

export function scoreTone(percent: number): { color: string; bar: string; label: string } {
  if (percent >= 90) return { color: "text-teal", bar: "border-teal", label: "Excellent" };
  if (percent >= 70) return { color: "text-gold-dark", bar: "border-gold", label: "Solide" };
  if (percent >= 50) return { color: "text-ink", bar: "border-ink", label: "À renforcer" };
  return { color: "text-accent", bar: "border-accent", label: "À retravailler" };
}
