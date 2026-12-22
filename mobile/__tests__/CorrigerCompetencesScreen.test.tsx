import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { ajouterCompetence, corrigerCompetence, supprimerCompetence } from '../src/api/endpoints';
import { CorrigerCompetencesScreen } from '../src/screens/CorrigerCompetencesScreen';

const mockEtat = { isLoading: false, isError: false, error: null, isRefetching: false, refetch: jest.fn() };

const mockProfilData = {
  niveaux_competences: [
    { id: 11, competence: { id: 1, nom: 'Python', categorie: 'Dev' }, niveau: 4, source: 'cv' },
    { id: 12, competence: { id: 2, nom: 'SQL', categorie: 'Data' }, niveau: 2, source: 'cv' },
  ],
};

jest.mock('../src/api/endpoints', () => ({
  ajouterCompetence: jest.fn().mockResolvedValue({}),
  corrigerCompetence: jest.fn().mockResolvedValue({}),
  supprimerCompetence: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../src/hooks/queries', () => ({
  useProfil: () => ({ ...mockEtat, data: mockProfilData }),
  useCompetences: () => ({ ...mockEtat, data: [] }),
  useInvalidateProfil: () => jest.fn().mockResolvedValue([]),
}));

const goBack = jest.fn();
const navigation = { goBack } as never;
const route = { key: 'k', name: 'CorrigerCompetences' } as never;

describe('CorrigerCompetencesScreen (écran 7)', () => {
  beforeEach(() => jest.clearAllMocks());

  it('liste les compétences avec leur niveau sur 5', async () => {
    const { getByText } = await render(<CorrigerCompetencesScreen navigation={navigation} route={route} />);
    expect(getByText('Python')).toBeTruthy();
    expect(getByText('4/5')).toBeTruthy();
    expect(getByText('2/5')).toBeTruthy();
  });

  it('« Enregistrer » est désactivé tant que rien n\'a changé', async () => {
    const { getByTestId } = await render(<CorrigerCompetencesScreen navigation={navigation} route={route} />);
    expect(getByTestId('enregistrer').props.accessibilityState.disabled).toBe(true);
  });

  it('ajuste un niveau (+), supprime une compétence et enregistre', async () => {
    const { getByLabelText, getByTestId, getByText, queryByText } = await render(
      <CorrigerCompetencesScreen navigation={navigation} route={route} />,
    );
    await fireEvent.press(getByLabelText('Augmenter Python'));
    expect(getByText('5/5')).toBeTruthy();
    await fireEvent.press(getByLabelText('Supprimer SQL'));
    expect(queryByText('2/5')).toBeNull();

    await fireEvent.press(getByTestId('enregistrer'));
    await waitFor(() => expect(goBack).toHaveBeenCalled());
    expect(corrigerCompetence).toHaveBeenCalledWith(11, 5);
    expect(supprimerCompetence).toHaveBeenCalledWith(12);
    expect(ajouterCompetence).not.toHaveBeenCalled();
  });

  it('borne le niveau à 5 (le bouton + se désactive)', async () => {
    const { getByLabelText } = await render(<CorrigerCompetencesScreen navigation={navigation} route={route} />);
    await fireEvent.press(getByLabelText('Augmenter Python')); // 4 -> 5
    expect(getByLabelText('Augmenter Python').props.accessibilityState?.disabled ?? true).toBeTruthy();
  });
});
