import React from 'react';
import { motion } from 'motion/react';
import { PowerButtonIcon } from './icons';
import { ClassicRasterImage } from './ClassicRasterImage';
import { ClassicConsoleController } from './useClassicConsole';

interface SplashScreenProps {
  ctrl: ClassicConsoleController;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ ctrl }) => {
  const { consoleSettings, assetOverrides, playBootChime, setScreen } = ctrl;

  const handlePowerOn = () => {
    playBootChime();
    setScreen('categories');
  };

  return (
    <div
      className="relative w-full h-full flex flex-col justify-between p-8 select-none overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #c9d3e3 0%, #b2bfd4 52%, #9aa7bd 100%)',
        fontFamily: 'Arial, "Liberation Sans", sans-serif',
      }}
    >
      {/* Top spacer */}
      <div className="h-3" />

      {/* Center White Card */}
      <div className="mx-auto w-[620px] bg-white rounded-[18px] border border-slate-400/80 shadow-[0_8px_24px_rgba(30,41,59,0.22)] overflow-hidden">
        <div className="px-10 pt-8 pb-6 flex flex-col items-center justify-center bg-white">
          <ClassicRasterImage
            assetKey="fotona_logo"
            overrides={assetOverrides}
            alt="Fotona — choose perfection"
            className="max-h-[115px] w-auto object-contain"
            fallback={
              <div className="flex flex-col items-center py-3">
                <div className="text-[64px] font-serif tracking-tight text-slate-900 leading-none flex items-start">
                  <span>Fotona</span>
                  <span className="inline-block w-4 h-4 rounded-full bg-[#dc2626] -ml-1 mt-1" />
                </div>
                <div className="text-sm tracking-wide text-slate-500 mt-1">
                  Ultra Performance Lasers
                </div>
              </div>
            }
          />
          <div className="mt-2 text-[15px] italic tracking-wide text-slate-600">
            choose perfection
          </div>
        </div>

        {/* Full-width red glossy model bar */}
        <div
          className="w-full py-3.5 px-6 text-center border-t border-red-900/40"
          style={{
            background:
              'linear-gradient(180deg, #e53935 0%, #c62828 48%, #9b1616 52%, #b71c1c 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.45)',
          }}
        >
          <span className="text-[28px] font-bold tracking-wide text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
            {consoleSettings.modelBarText || 'LightWalker NE'}
          </span>
        </div>
      </div>

      {/* Prompt Text & Bottom-Right Power Button */}
      <div className="relative flex items-center justify-center pb-6">
        <p className="text-[22px] font-bold text-[#c62828] tracking-wide drop-shadow-[0_1px_0_rgba(255,255,255,0.7)]">
          Press the ON button
        </p>

        <motion.button
          type="button"
          aria-label="Power on"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.94 }}
          onClick={handlePowerOn}
          className="absolute right-2 -bottom-1 rounded-full p-1 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-red-400/60 hover:drop-shadow-[0_0_16px_rgba(220,38,38,0.65)] transition-shadow"
        >
          <PowerButtonIcon size={96} title="Power ON" />
        </motion.button>
      </div>
    </div>
  );
};
