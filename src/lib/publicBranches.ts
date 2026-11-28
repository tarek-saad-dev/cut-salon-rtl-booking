/** Canonical branch identity shared by public pages, footer and JSON-LD. */
export const publicBranches = [
  {
    code: "GLEEM", path: "/branches/gleem", entityId: "/#gleem",
    name: "CUT Salon — Gleem", arabicName: "CUT Salon — جليم / سابا باشا",
    label: "جليم – سابا باشا", area: "جليم، الإسكندرية",
    address: "يسرى قمحة، فلمنج، قسم أول الرمل، الإسكندرية",
    streetAddress: "يسرى قمحة، فلمنج، قسم أول الرمل",
    mapUrl: "https://share.google/F4o7oOQVs3EJSgxaw",
    title: "حلاق رجالي في جليم وسابا باشا | CUT Salon",
    description: "تعرّف على خدمات وأسعار CUT Salon فرع جليم – سابا باشا في الإسكندرية، وموقع الصالون وكيفية حجز موعدك أونلاين.",
  },
  {
    code: "CAMP_CAESAR", path: "/branches/camp-shizar", entityId: "/#camp-caesar",
    name: "CUT Salon — Camp Caesar", arabicName: "CUT Salon — كامب شيزار",
    label: "كامب شيزار", area: "كامب شيزار، الإسكندرية",
    address: "كامب شيزار، الإسكندرية", streetAddress: null,
    mapUrl: "https://maps.app.goo.gl/217r3pLutcKFAW2x7",
    title: "حلاق رجالي في كامب شيزار | CUT Salon",
    description: "تعرّف على خدمات وأسعار CUT Salon فرع كامب شيزار في الإسكندرية، وموقع الصالون وكيفية حجز موعدك أونلاين.",
  },
] as const;

export type PublicBranch = (typeof publicBranches)[number];
export type PublicBranchPath = PublicBranch["path"];
export const publicContact = { telephone: "+201012126899", whatsapp: "https://wa.me/201012126899" } as const;
