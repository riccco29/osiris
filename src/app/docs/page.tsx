import type { Metadata } from 'next';
import DocsClient from './DocsClient';
import { ENDPOINT_COUNT } from './apiCatalog';

export const metadata: Metadata = {
  title: 'Documentation et référence de l’API',
  description: `Documentation officielle d’OSIRIS — guide d’auto-hébergement, référence de l’interface et référence complète de l’API pour l’ensemble des ${ENDPOINT_COUNT} points de terminaison couvrant l’aviation, le maritime, la sismique, les conflits, le cyber et les flux OSINT. Aucune clé d’API requise.`,
  alternates: { canonical: '/docs' },
  openGraph: {
    title: 'OSIRIS — Documentation et référence de l’API',
    description: `Guide d’auto-hébergement, référence de l’interface et référence complète de l’API pour l’ensemble des ${ENDPOINT_COUNT} points de terminaison OSIRIS.`,
    url: '/docs',
    type: 'article',
  },
};

export default function DocsPage() {
  return <DocsClient />;
}
