<<<<<<< Updated upstream
import React from "react";
//import { NavigationContainer } from "@react-navigation/native";

import RootNavigator from "./src/navigation/RootNavigator";

export default function App() {
  return (
      <RootNavigator />
=======
import React from 'react';
import { Provider } from 'react-redux';
import { store } from './src/store'; // <-- Ensure curly braces are present here!
import RootNavigator from './src/navigation/RootNavigator';

export default function App() {
  return (
    <Provider store={store}>
      <RootNavigator />
    </Provider>
>>>>>>> Stashed changes
  );
}