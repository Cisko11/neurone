const ERROR_MESSAGES: Record<string, string> = {
  AUTH_REQUIRED: "Connectez-vous pour jouer.",
  LEVEL_LOCKED: "Ce niveau est verrouillé. Réussissez le niveau précédent d'abord.",
  LEVEL_NOT_FOUND: "Ce niveau n'existe plus.",
  TEST_NOT_FOUND: "Ce test n'existe plus.",
  NO_QUESTIONS: "Ce quiz ne contient aucune question active pour le moment.",
  CATEGORY_NOT_FOUND: "Ce thème n'existe plus.",
  NO_EXERCISES: "Ce test ne contient aucun exercice pour le moment.",
  NO_DAILY_CHALLENGE: "Aucun défi n'est programmé aujourd'hui.",
  SESSION_EXPIRED: "La session a expiré. Relancez la partie.",
  SESSION_ALREADY_SUBMITTED: "Cette partie a déjà été validée.",
  SESSION_NOT_FOUND: "Session introuvable. Relancez la partie.",
};

export function readableError(message: string) {
  for (const key of Object.keys(ERROR_MESSAGES)) {
    if (message.includes(key)) return ERROR_MESSAGES[key];
  }
  return "Une erreur est survenue. Réessayez.";
}
