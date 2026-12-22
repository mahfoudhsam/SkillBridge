import { render } from '@testing-library/react-native';
import React from 'react';

import { SkillGauge } from '../src/components/Gauges';
import { StatusPill } from '../src/components/Pill';

describe('StatusPill', () => {
  it.each([
    ['acquis', '✓ Acquis'],
    ['a_renforcer', 'À renforcer'],
    ['a_acquerir', 'À acquérir'],
  ] as const)('affiche le libellé de %s', async (statut, libelle) => {
    const { getByText } = await render(<StatusPill statut={statut} />);
    expect(getByText(libelle)).toBeTruthy();
  });
});

describe('SkillGauge', () => {
  it('affiche le niveau sur 5 et un libellé accessible', async () => {
    const { getByText, getByLabelText } = await render(<SkillGauge nom="Python" niveau={4} />);
    expect(getByText('4/5')).toBeTruthy();
    expect(getByLabelText('Python : niveau 4 sur 5')).toBeTruthy();
  });

  it('borne le niveau entre 0 et 5', async () => {
    const { getByText } = await render(<SkillGauge nom="SQL" niveau={9} />);
    expect(getByText('5/5')).toBeTruthy();
  });
});
