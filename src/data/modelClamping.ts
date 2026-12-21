import {
  computePowerW,
  computePowerWFromFluence,
  getEffectiveSpotMm,
  syncSettingsPowerAndEnergy,
} from './protocols';
import {
  HandpieceSpec,
  LaserModelProfile,
  LaserSettings,
  PulseMode,
} from '../types/laser';

export function clampSettingsToModel(
  settings: LaserSettings,
  profile: LaserModelProfile,
  handpieces: HandpieceSpec[]
): LaserSettings {
  const supportsNd = profile.wavelengths.includes('Nd:YAG');
  const nextWavelength =
    settings.wavelength === 'Nd:YAG' && !supportsNd ? 'Er:YAG' : settings.wavelength;

  const isEr = nextWavelength === 'Er:YAG';
  const validModes: PulseMode[] = isEr
    ? profile.erPulseModes
    : profile.ndPulseModes.length > 0
    ? profile.ndPulseModes
    : ['MSP'];
  const nextPulseMode = validModes.includes(settings.pulseMode)
    ? settings.pulseMode
    : validModes[0] || 'SSP';

  const matchingHandpieces = handpieces.filter((hp) => hp.wavelength === nextWavelength);
  const currentHp =
    matchingHandpieces.find((hp) => hp.id === settings.handpieceId) ||
    matchingHandpieces[0] ||
    handpieces[0];

  const isMaxCwLike =
    profile.id === 'lightwalker-max' &&
    (settings.pulseMode === 'PIANO' || settings.pulseMode === 'SSMOOTH') &&
    settings.frequencyHz === 0;
  const isMaxFluenceMode =
    profile.id === 'lightwalker-max' &&
    (settings.centerDialMetric === 'J/cm2' ||
      currentHp?.id === 'R33-T' ||
      currentHp?.id === 'R33' ||
      currentHp?.id === 'R30A' ||
      currentHp?.id === 'FS01' ||
      currentHp?.id === 'PS03X' ||
      currentHp?.id === 'PS03X_LA' ||
      currentHp?.id === 'xRestartLong');
  const minFreq = isMaxCwLike ? 0 : isMaxFluenceMode ? 0.5 : 1;

  const modelMaxFreq = isEr ? profile.maxFrequencyErHz : profile.maxFrequencyNdHz;
  const maxFrequencyHz = Math.min(
    modelMaxFreq,
    settings.maxFrequencyHz ?? modelMaxFreq
  );
  const frequencyHz = Math.min(
    maxFrequencyHz,
    Math.max(minFreq, settings.frequencyHz)
  );

  const modelMaxPower = isEr ? profile.maxPowerErW : profile.maxPowerNdW;
  const modelMaxEnergy = isMaxFluenceMode
    ? Math.max(profile.maxEnergyNdMj, 200000)
    : isEr
    ? profile.maxEnergyErMj
    : profile.maxEnergyNdMj;

  let nextEnergy = settings.energyMj;
  let nextPower = settings.powerW;
  let nextFluence = settings.fluenceJcm2;
  const scaleMaxEnergyMj =
    settings.scaleMaxEnergyMj !== undefined
      ? Math.min(modelMaxEnergy, settings.scaleMaxEnergyMj)
      : isEr && profile.id === 'skypulse'
      ? Math.min(400, modelMaxEnergy)
      : undefined;
  const maxEnergyMj =
    settings.maxEnergyMj !== undefined
      ? Math.min(modelMaxEnergy, settings.maxEnergyMj)
      : scaleMaxEnergyMj;

  if (nextEnergy > modelMaxEnergy) {
    nextEnergy = modelMaxEnergy;
  }

  const dualPulse = nextPulseMode === 'SWEEPS' || nextPulseMode === 'R-SWEEPS';
  const spotMm = getEffectiveSpotMm(settings, currentHp);

  if (isMaxCwLike) {
    nextPower = 0;
  } else if (settings.centerDialMetric === 'J/cm2' && nextFluence !== undefined) {
    nextPower = computePowerWFromFluence(nextFluence, spotMm, frequencyHz, dualPulse);
  } else if (settings.centerDialMetric !== 'W' && settings.centerDialMetric !== 'mW') {
    nextPower = computePowerW(nextEnergy, frequencyHz, dualPulse);
  }

  // Enforce model average-power hardware cap (e.g. 4.2 W on SkyPulse)
  let adjustedFreq = frequencyHz;
  if (!isMaxCwLike && nextPower > modelMaxPower && modelMaxPower > 0) {
    nextPower = modelMaxPower;
    const pulsesPerSec = Math.max(0.5, adjustedFreq) * (dualPulse ? 2 : 1);
    const cappedEnergy = Math.max(5, Math.floor(((modelMaxPower * 1000) / pulsesPerSec) / 5) * 5);
    if (cappedEnergy < nextEnergy) {
      nextEnergy = cappedEnergy;
      nextPower = computePowerW(nextEnergy, adjustedFreq, dualPulse);
    } else {
      adjustedFreq = Math.max(
        1,
        Math.floor((modelMaxPower * 1000) / (Math.max(5, nextEnergy) * (dualPulse ? 2 : 1)))
      );
      nextPower = computePowerW(nextEnergy, adjustedFreq, dualPulse);
    }
    if (settings.centerDialMetric === 'J/cm2' && nextFluence !== undefined) {
      const ratio = modelMaxPower / Math.max(0.01, computePowerWFromFluence(nextFluence, spotMm, adjustedFreq, dualPulse));
      if (ratio < 1) {
        nextFluence = Number((nextFluence * ratio).toFixed(1));
      }
    }
  }

  const candidate: LaserSettings = {
    ...settings,
    wavelength: nextWavelength,
    pulseMode: nextPulseMode,
    dualPulse: dualPulse || undefined,
    handpieceId: currentHp?.id ?? settings.handpieceId,
    energyMj: nextEnergy,
    maxEnergyMj,
    scaleMaxEnergyMj,
    powerW: Number(nextPower.toFixed(3)),
    maxPowerW:
      settings.maxPowerW !== undefined
        ? Math.min(modelMaxPower, settings.maxPowerW)
        : undefined,
    scaleMaxPowerW:
      settings.scaleMaxPowerW !== undefined
        ? Math.min(modelMaxPower, settings.scaleMaxPowerW)
        : undefined,
    fluenceJcm2: nextFluence,
    frequencyHz: adjustedFreq,
    maxFrequencyHz,
  };

  return syncSettingsPowerAndEnergy(candidate, currentHp);
}
