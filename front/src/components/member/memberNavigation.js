export const memberGroups = [
  {
    title: "Espace matrimonial",
    items: [
      {
        label: "Tableau de bord",
        path: "/espace-membre",
        icon: "dashboard"
      },
      {
        label: "Découvrir",
        path: "/espace-membre/decouvrir",
        icon: "users"
      },
      {
        label: "Mes demandes",
        path: "/espace-membre/demandes",
        icon: "mail"
      },
      {
        label: "Mes échanges",
        path: "/espace-membre/echanges",
        icon: "messages"
      },
      {
        label: "Mes favoris",
        path: "/espace-membre/favoris",
        icon: "heart"
      }
    ]
  },
  {
    title: "Mon espace",
    items: [
      {
        label: "Mon profil",
        path: "/espace-membre/profil",
        icon: "user"
      },
      {
        label: "Mes critères",
        path: "/espace-membre/criteres",
        icon: "list"
      },
      {
        label: "Paramètres",
        path: "/espace-membre/parametres",
        icon: "settings"
      }
    ]
  },
  {
    title: "Assistance",
    items: [
      {
        label: "Règles du site",
        path: "/espace-membre/regles",
        icon: "book"
      },
      {
        label: "Aide et contact",
        path: "/espace-membre/aide",
        icon: "help"
      }
    ]
  }
];

export const memberPages = [
  ...memberGroups.flatMap(group => group.items),
  {
    label: "Notifications",
    path: "/espace-membre/notifications",
    icon: "bell"
  }
];

export function memberInitials(user) {
  return (
    `${user?.prenom?.[0] || ""}${user?.nom?.[0] || ""}`.toUpperCase()
    || user?.pseudo?.[0]?.toUpperCase()
    || "M"
  );
}