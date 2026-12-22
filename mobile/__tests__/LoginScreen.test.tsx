import { fireEvent, render, waitFor } from '@testing-library/react-native';
import React from 'react';

import { LoginScreen } from '../src/screens/LoginScreen';

const mockSignIn = jest.fn();
const mockSignUp = jest.fn();
jest.mock('../src/store/AuthContext', () => ({
  useAuth: () => ({ signIn: mockSignIn, signUp: mockSignUp, notice: null }),
}));

beforeEach(() => {
  mockSignIn.mockReset();
  mockSignUp.mockReset();
});

describe('LoginScreen (écran 8)', () => {
  it('refuse un e-mail invalide sans appeler l\'API', async () => {
    const { getByTestId, getByText } = await render(<LoginScreen />);
    await fireEvent.press(getByTestId('submit-auth'));
    expect(getByText('Adresse e-mail invalide.')).toBeTruthy();
    expect(mockSignIn).not.toHaveBeenCalled();
  });

  it('se connecte avec des identifiants valides', async () => {
    mockSignIn.mockResolvedValue(undefined);
    const { getByTestId, getByLabelText } = await render(<LoginScreen />);
    await fireEvent.changeText(getByLabelText('E-mail'), 'yasmine@supcom.tn');
    await fireEvent.changeText(getByLabelText('Mot de passe'), 'password123');
    await fireEvent.press(getByTestId('submit-auth'));
    await waitFor(() => expect(mockSignIn).toHaveBeenCalledWith('yasmine@supcom.tn', 'password123'));
  });

  it('affiche l\'erreur renvoyée par le serveur', async () => {
    mockSignIn.mockRejectedValue(new Error('Email ou mot de passe incorrect'));
    const { getByTestId, getByLabelText, findByText } = await render(<LoginScreen />);
    await fireEvent.changeText(getByLabelText('E-mail'), 'yasmine@supcom.tn');
    await fireEvent.changeText(getByLabelText('Mot de passe'), 'faux');
    await fireEvent.press(getByTestId('submit-auth'));
    expect(await findByText('Email ou mot de passe incorrect')).toBeTruthy();
  });

  it('exige 8 caractères à l\'inscription', async () => {
    const { getByText, getByTestId, getByLabelText } = await render(<LoginScreen />);
    await fireEvent.press(getByText('Inscription'));
    await fireEvent.changeText(getByLabelText('Nom complet'), 'Lina');
    await fireEvent.changeText(getByLabelText('E-mail'), 'lina@supcom.tn');
    await fireEvent.changeText(getByLabelText('Mot de passe'), 'court');
    await fireEvent.press(getByTestId('submit-auth'));
    expect(getByText('Au moins 8 caractères.')).toBeTruthy();
    expect(mockSignUp).not.toHaveBeenCalled();
  });
});
