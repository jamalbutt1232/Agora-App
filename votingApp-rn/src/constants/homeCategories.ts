/** Left column category tiles — parity with `dummy_data.dart` `DUMMY_CATEGORIES_LEFT` + `CategoryItem`. */
export type HomeCategoryTile = {
  id: string;
  /** i18n key under default namespace, e.g. `home.categoriesPoliticians`. */
  titleKey: string;
  /** `MaterialIcons` name (vector substitute for Flutter PNG tiles). */
  icon: string;
};

export const HOME_CATEGORY_TILES_LEFT: HomeCategoryTile[] = [
  { id: "c1", titleKey: "home.categoriesPoliticians", icon: "people" },
];
