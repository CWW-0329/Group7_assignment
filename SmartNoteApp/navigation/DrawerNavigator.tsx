// Drawer Navigator creates the side menu of the app.
// It wraps the whole app inside NavigationContainer.
// The drawer gives access to the Main app and the About screen.

import React from 'react';
import {NavigationContainer} from '@react-navigation/native';
import {createDrawerNavigator} from '@react-navigation/drawer';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {RootDrawerParamList} from '../types/NavigationTypes';
import TabNavigator from './TabNavigator';
import AboutScreen from '../screens/AboutScreen';

const Drawer = createDrawerNavigator<RootDrawerParamList>();

// Drawer navigation is the side menu of the app.
const DrawerNavigator = () => {
  return (
    <NavigationContainer>
      <Drawer.Navigator
        screenOptions={({route}) => ({
          headerShown: route.name !== 'Main',
          drawerActiveTintColor: '#2563EB',
          drawerIcon: ({color, size}) => {
            const iconName = route.name === 'About' ? 'information-circle-outline' : 'home-outline';
            return <Ionicons name={iconName} size={size} color={color} />;
          },
        })}>
        <Drawer.Screen name="Main" component={TabNavigator} options={{title: 'Home'}} />
        <Drawer.Screen name="About" component={AboutScreen} />
      </Drawer.Navigator>
    </NavigationContainer>
  );
};

export default DrawerNavigator;
