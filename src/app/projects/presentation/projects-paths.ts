import {RecipeKind} from '../domain/model/recipe.entity';

/** /proyectos → /proyectos/:seriesId → /proyectos/:seriesId/:kind (ventana, mampara, puerta). */
export const PROJECTS_PATH = '/proyectos';

/** Material icon of each kind of project. */
export const RECIPE_KIND_ICON: Readonly<Record<RecipeKind, string>> = {WINDOW: 'window', MAMPARA: 'door_sliding', DOOR: 'door_front'};
