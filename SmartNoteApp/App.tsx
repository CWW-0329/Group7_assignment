// Main starting component for the Smart Note App.
// This file only loads the Drawer Navigator.
// The real screens are controlled by the navigators inside the navigation folder.

import React from 'react';
import DrawerNavigator from './navigation/DrawerNavigator';

// Root component of the app.
// DrawerNavigator contains the Drawer, Tab, and Stack navigation structure.
const App = () => {
  return <DrawerNavigator />;
};

export default App;
