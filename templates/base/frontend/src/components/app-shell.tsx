'use client';

import type { ReactNode } from 'react';
import { SpringArt } from '../app/spring-art';
import { frontendName } from '../lib/frontend-name';

export function AppShell({ wide = false, children }: { wide?: boolean; children: ReactNode }) {
  return (
    <main className={wide ? 'shell shell-wide' : 'shell'}>
      <aside className="poster" aria-label="SpringNext">
        <div className="brand"><i aria-hidden="true">↗</i> SpringNext</div>
        <SpringArt />
        <div className="stack">Spring Boot <em>×</em> {frontendName}</div>
      </aside>
      <section className="workspace">
        <div className={wide ? 'panel panel-wide' : 'panel'}>{children}</div>
      </section>
    </main>
  );
}
