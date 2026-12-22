import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { validerEquipe } from '../src/api/endpoints';
import type { EquipeSuggeree } from '../src/api/types';
import { EquipeProposeeScreen } from '../src/screens/EquipeProposeeScreen';

const mockEtat = { isLoading: false, isError: false, error: null, isRefetching: false, refetch: jest.fn() };

const mockEquipe: EquipeSuggeree = {
  equipe_id: 10,
  validee: false,
  score_couverture: 0.8,
  couverture: '4/5',
  membres: [
    { id: 1, nom: 'Sarra', competences_apportees: ['Backend', 'DevOps'] },
    { id: 2, nom: 'Mehdi', competences_apportees: ['Interface'] },
    { id: 3, nom: 'Yasmine', competences_apportees: ['Machine learning'] },
  ],
  competences: [
    { nom: 'Backend', couverte: true, couverte_par: ['Sarra'] },
    { nom: 'DevOps', couverte: true, couverte_par: ['Sarra'] },
    { nom: 'Interface', couverte: true, couverte_par: ['Mehdi'] },
    { nom: 'Machine learning', couverte: true, couverte_par: ['Yasmine'] },
    { nom: 'Présentation orale', couverte: false, couverte_par: [] },
  ],
};

jest.mock('../src/api/endpoints', () => ({ validerEquipe: jest.fn(), suggererEquipes: jest.fn() }));
jest.mock('../src/hooks/queries', () => ({
  keys: { equipes: (id: number) => ['equipes', id], projets: ['projets'], projet: (id: number) => ['projet', id] },
  useProjet: () => ({ ...mockEtat, data: { id: 7, titre: 'Plateforme PFA' } }),
  useEquipes: () => ({ ...mockEtat, data: [mockEquipe] }),
}));

const navigate = jest.fn();
const navigation = { navigate } as never;
const route = { key: 'k', name: 'EquipeProposee', params: { projetId: 7 } } as never;

async function rendre() {
  return await render(
    <QueryClientProvider client={new QueryClient()}>
      <EquipeProposeeScreen navigation={navigation} route={route} />
    </QueryClientProvider>,
  );
}

describe('EquipeProposeeScreen (écran 4)', () => {
  it('affiche la couverture 4/5, les membres et la compétence manquante', async () => {
    const { getByTestId, getByText } = await rendre();
    expect(getByTestId('couverture').props.children.join('')).toBe('4 / 5');
    expect(getByText('Projet PFA · Plateforme PFA')).toBeTruthy();
    expect(getByText('Sarra')).toBeTruthy();
    expect(getByText('Apporte : Backend, DevOps')).toBeTruthy();
    expect(getByText('✕ Présentation orale')).toBeTruthy();
    expect(getByText('✓ Backend')).toBeTruthy();
  });

  it('ouvre le profil d\'un membre', async () => {
    const { getAllByText } = await rendre();
    await fireEvent.press(getAllByText('Profil')[0]);
    expect(navigate).toHaveBeenCalledWith('ProfilEtudiant', {
      etudiantId: 1,
      apporte: ['Backend', 'DevOps'],
    });
  });

  it('valide l\'équipe affichée', async () => {
    (validerEquipe as jest.Mock).mockResolvedValue({});
    const { getByTestId } = await rendre();
    await fireEvent.press(getByTestId('valider-equipe'));
    await waitFor(() => expect(validerEquipe).toHaveBeenCalledWith(7, 10));
  });
});
