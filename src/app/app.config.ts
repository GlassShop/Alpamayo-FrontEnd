import { ApplicationConfig, computed, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withNavigationErrorHandler } from '@angular/router';
import { AppErrorStore } from './shared/application/app-error.store';

import { routes } from './app.routes';
import {provideHttpClient, withInterceptors} from '@angular/common/http';
import {provideTranslateService} from '@ngx-translate/core';
import {provideTranslateHttpLoader} from '@ngx-translate/http-loader';
import {iamInterceptor} from './iam/infrastructure/iam.interceptor';
import {WORK_IN_PROGRESS} from './shared/application/work-in-progress';
import {QuotingStore} from './quoting/application/quoting.store';
import {CURRENT_QUOTE_PATH} from './quoting/presentation/quote-cart.adapter';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // The quote being built is shown in the top bar while it has something.
    {
      provide: WORK_IN_PROGRESS,
      useFactory: () => {
        const quoting = inject(QuotingStore);
        return {count: quoting.rowCount, total: quoting.total, editingNumber: computed(() => quoting.editing()?.number ?? null), link: CURRENT_QUOTE_PATH};
      }
    },
    provideHttpClient(withInterceptors([iamInterceptor])),
    provideTranslateService({
      loader: provideTranslateHttpLoader({ prefix: './i18n/', suffix: '.json'}),
      fallbackLang: 'es',
    }),
    // A page that fails to open must never leave a blank screen.
    provideRouter(routes, withNavigationErrorHandler(event => inject(AppErrorStore).handleNavigationError(event.error)))
  ]
};
