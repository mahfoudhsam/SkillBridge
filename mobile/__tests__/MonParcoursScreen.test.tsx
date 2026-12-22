import { fireEvent, render } from '@testing-library/react-native';
import React from 'react';

import type { Ecart } from '../src/api/types';
import { MonParcoursScreen } from '../src/screens/MonParcoursScreen';

const mockEtat = { isLoading: false, isError: false, error: null, isRefetching: false, refetch: jest.fn() };

const ECART: Ecart = {
  metier_id: 1,
  metier_nom: 'Data Scientist',
  competences: [
    { nom: 'Python', niveau_etudiant: 4, niveau_requis: 4, statut: 'acquis' },
    { nom: 'Statistiques', niveau_etudiant: 0, niveau_requis: 4, statut: 'a_acquerir' },
    { nom: 'Machine learning', niveau_etudiant: 2, niveau_requis: 4, statut: 'a_renforcer' },
    { nom: 'SQL', niveau_etudiant: 2, niveau_requis: 3, statut: 'a_renforcer' },
    { nom: 'Visualisation', niveau_etudiant: 0, niveau_requis: 3, statut: 'a_acquerir' },
  ],
  resume: { acquis: 1, a_renforcer: 2, a_acquerir: 2 },
};

const mockProfil = jest.fn();
const mockEcart = jest.fn();
jest.mock('../src/hooks/queries', () => ({
  useProfil: () => mockProfil(),
  useEcart: () => mockEcart(),
}));

const navigate = jest.fn();
const navigation = { navigate } as never;
const route = { key: 'k', name: 'MonParcours' } as never;

describe('MonParcoursScreen (écran 2)', () => {
  beforeEach(() => {
    mockProfil.mockReturnValue({ ...mockEtat, data: { metier_cible: { id: 1, nom: 'Data Scientist' } } });
    mockEcart.mockReturnValue({ ...mockEtat, data: ECART });
  });

  it('affiche le métier cible, le résumé et les pastilles de statut', async () => {
    const { getByText, getAllByText } = await render(<MonParcoursScreen navigation={navigation} route={route} />);
    expect(getByText('Data Scientist')).toBeTruthy();
    expect(getByText('4 compétences à développer sur 5')).toBeTruthy();
    expect(getByText('✓ Acquis')).toBeTruthy();
    expect(getAllByText('À renforcer')).toHaveLength(2);
    expect(getAllByText('À acquérir')).toHaveLength(2);
  });

  it('navigue vers le choix du métier et vers les formations', async () => {
    const { getByTestId, getByText } = await render(<MonParcoursScreen navigation={navigation} route={route} />);
    await fireEvent.press(getByTestId('changer-metier'));
    expect(navigate).toHaveBeenCalledWith('ChoixMetier');
    await fireEvent.press(getByText('Voir les formations recommandées'));
    expect(navigate).toHaveBeenCalledWith('Formations');
  });

  it('propose de choisir un métier quand aucun n\'est défini (état vide)', async () => {
    mockProfil.mockReturnValue({ ...mockEtat, data: { metier_cible: null } });
    mockEcart.mockReturnValue({ ...mockEtat, data: undefined });
    const { getByText } = await render(<MonParcoursScreen navigation={navigation} route={route} />);
    expect(getByText('Aucun métier cible')).toBeTruthy();
  });

  it('affiche un message clair et « Réessayer » en cas d\'erreur réseau', async () => {
    const erreur = Object.assign(new Error('Network Error'), { isAxiosError: true, response: undefined });
    mockProfil.mockReturnValue({ ...mockEtat, data: undefined, isError: true, error: erreur });
    const { getByText } = await render(<MonParcoursScreen navigation={navigation} route={route} />);
    expect(getByText('Hors ligne')).toBeTruthy();
    expect(getByText('Réessayer')).toBeTruthy();
  });
});
