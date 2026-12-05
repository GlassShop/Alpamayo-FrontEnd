import {Routes} from '@angular/router';
import {SectionLayout, SectionTab} from '../../shared/presentation/components/section-layout/section-layout';
import {pageTitle} from '../../shared/presentation/page-title';
import {PROJECTS_PATH, SHEETS_PATH} from './projects-paths';

const projectStart = () => import('./views/project-start/project-start').then(m => m.ProjectStart);
const projectQuote = () => import('./views/project-quote/project-quote').then(m => m.ProjectQuote);
const projectSheets = () => import('./views/project-sheets/project-sheets').then(m => m.ProjectSheets);
const projectSheet = () => import('./views/project-sheet/project-sheet').then(m => m.ProjectSheet);

const TABS: readonly SectionTab[] = [
  {link: PROJECTS_PATH, labelKey: 'projects.tabs.quote', icon: 'calculate', exact: false},
  {link: SHEETS_PATH, labelKey: 'projects.tabs.sheets', icon: 'assignment'},
];

/**
 * The Proyectos menu entry. Cotizar: the series, what to build with it
 * (ventana, mampara, puerta) and then the measures. Fichas: the contracts
 * with projects, each with its measures, cut list and materials.
 */
export const projectsSectionRoutes: Routes = [{
  path: '',
  component: SectionLayout,
  data: {labelKey: 'nav.projects', tabs: TABS, permission: 'quote'},
  children: [
    {path: '', pathMatch: 'full', redirectTo: 'cotizar'},
    {path: 'cotizar', loadComponent: projectStart, title: pageTitle('Proyectos'), data: {permission: 'quote'}},
    {path: 'cotizar/:seriesId', loadComponent: projectStart, title: pageTitle('Proyectos'), data: {permission: 'quote'}},
    {path: 'cotizar/:seriesId/:kind', loadComponent: projectQuote, title: pageTitle('Proyectos'), data: {permission: 'quote'}},
    {path: 'fichas', loadComponent: projectSheets, title: pageTitle('Fichas de proyecto'), data: {permission: 'quote'}},
    {path: 'fichas/:quoteId', loadComponent: projectSheet, title: pageTitle('Ficha del proyecto'), data: {permission: 'quote'}},
  ]
}];
