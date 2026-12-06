import {RecipeKind} from '../domain/model/recipe.entity';

/** Cotizar: /proyectos/cotizar → /proyectos/cotizar/:seriesId → /proyectos/cotizar/:seriesId/:kind (ventana, mampara, puerta). */
export const PROJECTS_PATH = '/proyectos/cotizar';

/** Fichas: /proyectos/fichas → /proyectos/fichas/:quoteId, the sheet of the projects of a contract. */
export const SHEETS_PATH = '/proyectos/fichas';

/** Material icon of each kind of project. */
export const RECIPE_KIND_ICON: Readonly<Record<RecipeKind, string>> = {WINDOW: 'window', MAMPARA: 'door_sliding', DOOR: 'door_front', WALL: 'grid_view'};
