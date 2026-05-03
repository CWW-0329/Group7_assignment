// Bottom Tab Navigator separates the app into main sections.
// Notes tab: create/read/update/delete notes.
// Categories tab: manage note categories.
// Cloud Sync tab: connect to API server and synchronize notes.

import React from 'react';
import {TouchableOpacity} from 'react-native';
import {DrawerActions} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {MainTabParamList} from '../types/NavigationTypes';
import NoteStackNavigator from './NoteStackNavigator';
import CategoriesScreen from '../screens/CategoriesScreen';
import CloudSyncScreen from '../screens/CloudSyncScreen';

const Tab = createBottomTabNavigator<MainTabParamList>();

// Bottom tabs for Notes, Categories, and Cloud Sync.
const TabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({route, navigation}) => ({
        headerShown: route.name !== 'Notes',
        headerTitleAlign: 'center',
        tabBarActiveTintColor: '#2563EB',
        tabBarInactiveTintColor: '#6B7280',
        headerLeft: () =>
          route.name === 'Notes' ? null : (
            <TouchableOpacity
              style={{paddingHorizontal: 16, paddingVertical: 8}}
              accessibilityLabel="Open drawer menu"
              onPress={() => {
                const drawerNavigation = navigation.getParent();

                if (drawerNavigation) {
                  drawerNavigation.dispatch(DrawerActions.openDrawer());
                  return;
                }

                navigation.dispatch(DrawerActions.openDrawer());
              }}>
              <Ionicons name="menu-outline" size={28} color="#111827" />
            </TouchableOpacity>
          ),
        // Choose a different icon for each tab.
        tabBarIcon: ({color, size}) => {
          let iconName = 'document-text-outline';
          if (route.name === 'Categories') iconName = 'folder-outline';
          if (route.name === 'CloudSync') iconName = 'cloud-upload-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}>
      <Tab.Screen name="Notes" component={NoteStackNavigator} />
      <Tab.Screen name="Categories" component={CategoriesScreen} />
      <Tab.Screen name="CloudSync" component={CloudSyncScreen} options={{title: 'Cloud Sync'}} />
    </Tab.Navigator>
  );
};

export default TabNavigator;
