import { assertTransportSecurity, isSecureUrl } from '../src/api/config';
import { toMessage } from '../src/api/errors';
import { clamp, pourcentage } from '../src/utils/format';
import { initiale, normaliser, prenom, suggererCompetences } from '../src/utils/texte';

const REFERENTIEL = ['Backend', 'DevOps', 'Interface', 'Machine learning', 'Présentation orale', 'SQL'].map((nom, id) => ({
  id,
  nom,
}));

describe('suggererCompetences (écran 11)', () => {
  it('détecte les compétences évoquées par la description de la maquette', () => {
    const description =
      'Plateforme web qui analyse des données et affiche les résultats dans une interface, déployée en ligne.';
    const noms = suggererCompetences(description, REFERENTIEL).map((c) => c.nom);
    expect(noms).toEqual(expect.arrayContaining(['Interface', 'DevOps', 'Machine learning']));
    expect(noms).not.toContain('SQL');
  });

  it('ignore la casse et les accents, et renvoie [] pour un texte vide', () => {
    expect(suggererCompetences('PRÉSENTATION finale', REFERENTIEL).map((c) => c.nom)).toContain('Présentation orale');
    expect(suggererCompetences('   ', REFERENTIEL)).toEqual([]);
  });
});

describe('texte et format', () => {
  it('normalise, extrait le prénom et l\'initiale', () => {
    expect(normaliser('Écran À Été')).toBe('ecran a ete');
    expect(prenom('Yasmine Ben Salah')).toBe('Yasmine');
    expect(initiale('  sarra')).toBe('S');
  });
  it('formate les pourcentages et borne les valeurs', () => {
    expect(pourcentage(0.6155)).toBe('62 %');
    expect(clamp(9, 0, 5)).toBe(5);
    expect(clamp(-1, 0, 5)).toBe(0);
  });
});

describe('sécurité du transport (MASVS-NETWORK)', () => {
  it('reconnaît les URL HTTPS', () => {
    expect(isSecureUrl('https://api.skillbridge.tn')).toBe(true);
    expect(isSecureUrl('http://10.0.2.2:8000')).toBe(false);
  });
  it('refuse le HTTP hors développement, le tolère en développement', () => {
    expect(() => assertTransportSecurity('http://exemple.tn', false)).toThrow(/HTTPS/);
    expect(() => assertTransportSecurity('https://exemple.tn', false)).not.toThrow();
    expect(() => assertTransportSecurity('http://10.0.2.2:8000', true)).not.toThrow();
  });
});

describe('messages d\'erreur', () => {
  it('traduit une erreur réseau en message « hors ligne »', () => {
    const erreurReseau = Object.assign(new Error('Network Error'), { isAxiosError: true, response: undefined });
    expect(toMessage(erreurReseau)).toMatch(/hors ligne/i);
  });
  it('reprend le détail renvoyé par l\'API', () => {
    const erreur = Object.assign(new Error('x'), {
      isAxiosError: true,
      response: { status: 401, data: { detail: 'Email ou mot de passe incorrect' } },
    });
    expect(toMessage(erreur)).toBe('Email ou mot de passe incorrect');
  });
});
