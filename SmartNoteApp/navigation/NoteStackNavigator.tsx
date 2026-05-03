// navigation/NoteStackNavigator.tsx
// Stack Navigator controls the note workflow screens.
// It lets the user move from Notes Home to Add Note, Note Detail, and Edit Note.
// The Home screen also has a drawer menu icon at the top left.

import React from 'react';
import {TouchableOpacity} from 'react-native';
import {DrawerActions} from '@react-navigation/native';
import {createStackNavigator} from '@react-navigation/stack';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {NoteStackParamList} from '../types/NavigationTypes';
import HomeScreen from '../screens/HomeScreen';
import AddNoteScreen from '../screens/AddNoteScreen';
import NoteDetailScreen from '../screens/NoteDetailScreen';
import EditNoteScreen from '../screens/EditNoteScreen';

const Stack = createStackNavigator<NoteStackParamList>();

// Stack navigation for note CRUD screens.
const NoteStackNavigator = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTitleAlign: 'center',
        headerTintColor: '#111827',
      }}>
      <Stack.Screen
        name="NotesHome"
        component={HomeScreen}
        options={({navigation}) => ({
          title: 'Smart Notes',
          headerLeft: () => (
            <TouchableOpacity
              style={{paddingHorizontal: 16, paddingVertical: 8}}
              accessibilityLabel="Open drawer menu"
              onPress={() => {
                // NotesHome is inside Stack -> Tab -> Drawer.
                // getParent twice reaches the Drawer Navigator.
                const drawerNavigation = navigation.getParent()?.getParent();

                if (drawerNavigation) {
                  drawerNavigation.dispatch(DrawerActions.openDrawer());
                  return;
                }

                navigation.dispatch(DrawerActions.openDrawer());
              }}>
              <Ionicons name="menu-outline" size={28} color="#111827" />
            </TouchableOpacity>
          ),
        })}
      />
      <Stack.Screen name="AddNote" component={AddNoteScreen} options={{title: 'Add Note'}} />
      <Stack.Screen name="NoteDetail" component={NoteDetailScreen} options={{title: 'Note Details'}} />
      <Stack.Screen name="EditNote" component={EditNoteScreen} options={{title: 'Edit Note'}} />
    </Stack.Navigator>
  );
};

export default NoteStackNavigator;
