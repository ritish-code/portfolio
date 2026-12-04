import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { RbacLab } from './app/rbac-lab';

// Boot Angular without a root component and expose RbacLab as <ng-rbac-lab>,
// so any host (here: a React app) can render it like a native element.
createApplication({ providers: [provideBrowserGlobalErrorListeners()] })
  .then((app) => {
    if (!customElements.get('ng-rbac-lab')) {
      customElements.define('ng-rbac-lab', createCustomElement(RbacLab, { injector: app.injector }));
    }
  })
  .catch((err: unknown) => console.error('ng-lab failed to boot', err));
