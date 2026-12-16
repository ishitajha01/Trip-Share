module.exports = ({ config }) => {
  if (process.env.TRIPSHARE_EMULATOR_BUILD !== '1') return config;
  return {
    ...config,
    name: 'TripShare Emulator',
    android: { ...config.android, package: 'com.tripshare.emulator' },
  };
};
